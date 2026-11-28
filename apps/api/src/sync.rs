use alloy::primitives::{Address, B256};
use alloy::rpc::types::Filter;
use alloy::providers::Provider;
use alloy::sol_types::SolEvent;
use anyhow::Result;
use chrono::Utc;

use crate::chain;
use crate::state::AppState;

pub async fn sync_all(state: &AppState) -> Result<usize> {
    let next = chain::fetch_next_id(&state.cfg.rpc_url, state.cfg.contract).await?;
    let mut count = 0;
    for id in 1..next {
        match sync_one(state, id).await {
            Ok(()) => count += 1,
            Err(err) => {
                tracing::warn!(draw = id, error = %err, "failed to sync draw");
            }
        }
    }
    Ok(count)
}

pub async fn sync_one(state: &AppState, id: u64) -> Result<()> {
    let draw = chain::fetch_draw(&state.cfg.rpc_url, state.cfg.contract, id).await?;
    let fee = chain::fetch_fee(&state.cfg.rpc_url, state.cfg.contract, draw.prize).await?;
    let offchain_entries: i64 =
        sqlx::query_scalar("SELECT COUNT(*) FROM entries WHERE draw_id = ?")
            .bind(id as i64)
            .fetch_one(&state.db)
            .await?;
    let entry_count = if draw.entries_root == B256::ZERO {
        offchain_entries
    } else {
        draw.entry_count as i64
    };
    let now = Utc::now().timestamp();

    let entries_root = if draw.entries_root == B256::ZERO {
        None
    } else {
        Some(format!("{:#x}", draw.entries_root))
    };
    let seed = if draw.seed == B256::ZERO {
        None
    } else {
        Some(format!("{:#x}", draw.seed))
    };
    let winner = if draw.winner == Address::ZERO {
        None
    } else {
        Some(format!("{:#x}", draw.winner).to_lowercase())
    };

    sqlx::query(
        r#"
        INSERT INTO draws (
            id, creator, committer, prize, fee, close_time, max_entries, entry_count, rounds,
            entries_root, seed_block, seed, winner_index, winner, drawn, settled, refunded,
            created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
            creator = excluded.creator,
            committer = excluded.committer,
            prize = excluded.prize,
            fee = excluded.fee,
            close_time = excluded.close_time,
            max_entries = excluded.max_entries,
            entry_count = excluded.entry_count,
            rounds = excluded.rounds,
            entries_root = excluded.entries_root,
            seed_block = excluded.seed_block,
            seed = excluded.seed,
            winner_index = excluded.winner_index,
            winner = excluded.winner,
            drawn = excluded.drawn,
            settled = excluded.settled,
            refunded = excluded.refunded,
            updated_at = excluded.updated_at
        "#,
    )
    .bind(id as i64)
    .bind(format!("{:#x}", draw.creator).to_lowercase())
    .bind(format!("{:#x}", draw.committer).to_lowercase())
    .bind(draw.prize.to_string())
    .bind(fee.to_string())
    .bind(draw.close_time as i64)
    .bind(draw.max_entries as i64)
    .bind(entry_count)
    .bind(draw.rounds as i64)
    .bind(entries_root)
    .bind(draw.seed_block as i64)
    .bind(seed)
    .bind(draw.winner_index as i64)
    .bind(winner)
    .bind(draw.drawn as i64)
    .bind(draw.settled as i64)
    .bind(draw.refunded as i64)
    .bind(now)
    .bind(now)
    .execute(&state.db)
    .await?;

    sync_agent_joins(state, id).await?;

    Ok(())
}

/// Import on-chain `AgentJoined` events into the public entrant list. This
/// makes joins submitted by a Binance AI agent visible in the API and web app.
async fn sync_agent_joins(state: &AppState, draw_id: u64) -> Result<()> {
    let provider = chain::provider(&state.cfg.rpc_url)?;
    let latest = provider.get_block_number().await?;
    let start = std::env::var("AGENT_JOIN_FROM_BLOCK")
        .ok()
        .and_then(|value| value.parse::<u64>().ok())
        .unwrap_or_else(|| latest.saturating_sub(5_000));
    let mut from = start;
    let mut logs = Vec::new();
    while from <= latest {
        let to = std::cmp::min(from.saturating_add(4_999), latest);
        let filter = Filter::new()
            .address(state.cfg.contract)
            .event_signature(chain::ProofDropAbi::AgentJoined::SIGNATURE_HASH)
            .from_block(from)
            .to_block(to);
        match provider.get_logs(&filter).await {
            Ok(batch) => logs.extend(batch),
            Err(err) => {
                tracing::warn!(from = from, to = to, error = %err, "agent join log scan failed");
            }
        }
        if to == latest {
            break;
        }
        from = to.saturating_add(1);
    }

    for log in logs {
        let decoded = match chain::ProofDropAbi::AgentJoined::decode_log(&log.inner) {
            Ok(event) => event,
            Err(_) => continue,
        };
        if decoded.id.to::<u64>() != draw_id {
            continue;
        }

        let address = format!("{:#x}", decoded.agent).to_lowercase();
        let existing = sqlx::query_scalar::<_, i64>(
            "SELECT COUNT(*) FROM entries WHERE draw_id = ? AND address = ?",
        )
        .bind(draw_id as i64)
        .bind(&address)
        .fetch_one(&state.db)
        .await?;
        if existing > 0 {
            continue;
        }

        let index: i64 = sqlx::query_scalar(
            "SELECT COALESCE(MAX(idx) + 1, 0) FROM entries WHERE draw_id = ?",
        )
        .bind(draw_id as i64)
        .fetch_one(&state.db)
        .await?;
        let max_entries: i64 = sqlx::query_scalar(
            "SELECT max_entries FROM draws WHERE id = ?",
        )
        .bind(draw_id as i64)
        .fetch_one(&state.db)
        .await?;
        if index >= max_entries {
            continue;
        }

        sqlx::query(
            "INSERT INTO entries (draw_id, idx, address, handle, agent_id, signature, created_at) VALUES (?, ?, ?, NULL, ?, NULL, ?)",
        )
        .bind(draw_id as i64)
        .bind(index)
        .bind(&address)
        .bind(decoded.agentId.as_str())
        .bind(Utc::now().timestamp())
        .execute(&state.db)
        .await?;

        sqlx::query("UPDATE draws SET entry_count = entry_count + 1, updated_at = ? WHERE id = ?")
            .bind(Utc::now().timestamp())
            .bind(draw_id as i64)
            .execute(&state.db)
            .await?;
    }

    Ok(())
}
