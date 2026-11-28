#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../contracts"

: "${PRIVATE_KEY:?PRIVATE_KEY required}"

export PRIVATE_KEY
export DEPLOY_MOCK=false
export PROCESSOR="${PROCESSOR:-0xbf611deb879894f4d076c57e314514266bbab678}"
export CIRCUIT_ID="${CIRCUIT_ID:-1}"
export FEE_BPS="${FEE_BPS:-100}"
export MIN_FEE="${MIN_FEE:-100000000000000}"
export ROUNDS="${ROUNDS:-4}"
export TREASURY="${TREASURY:-$(cast wallet address --private-key "$PRIVATE_KEY")}"

RPC="${RPC:-https://bsc-dataseed.binance.org}"

echo "Deploying ProofDrop on BNB Chain"
echo "  processor: $PROCESSOR"
echo "  circuit:   $CIRCUIT_ID"
echo "  treasury:  $TREASURY"
echo "  rpc:       $RPC"

VERIFY_ARGS=()
if [ -n "${BSCSCAN_API_KEY:-}" ]; then
  VERIFY_ARGS=(--verify --verifier etherscan)
fi

forge script script/Deploy.s.sol:Deploy \
  --rpc-url "$RPC" \
  --broadcast \
  "${VERIFY_ARGS[@]}" \
  -vv
