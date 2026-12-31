#!/bin/sh
set -eu
: "${OPENAI_API_KEY:?Set the model key}"
: "${SANDBOX_API_URL:?Set the bridge URL}"
: "${SANDBOX_API_KEY:?Set the bridge token}"
export OLLUPI_TOKENS="tok-a=alice,tok-b=bob"

go build -tags sqlite_fts5 -o ./shard-demo ./shard-host.go
data=$(mktemp -d)
echo "Demo data: $data"
pids=""
stop_demo() {
  for pid in $pids; do kill "$pid" 2>/dev/null || true; done
  wait
}
trap stop_demo EXIT
trap 'exit 130' INT TERM

# Let each writer finish initialization before the next opens the catalog.
start_demo_process() {
  port=$1
  shift
  ./shard-demo -catalog "$data/catalog.sqlite" -listen "127.0.0.1:$port" "$@" &
  pid=$!
  pids="$pids $pid"
  echo "Port $port, PID $pid"
}

wait_for_health() {
  attempts=0
  until curl -fs --max-time 1 "http://127.0.0.1:$1/healthz" >/dev/null; do
    kill -0 "$pid"
    attempts=$((attempts + 1))
    if [ "$attempts" -ge 20 ]; then echo "Port $1 not ready" >&2; return 1; fi
    sleep 1
  done
}

start_demo_process 8080 -role router
wait_for_health 8080
start_demo_process 9001 -role shard -shard s1 -home "$data/s1" -advertise http://127.0.0.1:9001
wait_for_health 9001
start_demo_process 9002 -role shard -shard s2 -home "$data/s2" -advertise http://127.0.0.1:9002
wait_for_health 9002
start_demo_process 9011 -role shard -shard s1 -home "$data/s1" -advertise http://127.0.0.1:9011
wait
