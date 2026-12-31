#!/bin/sh
set -e
cd "$(dirname "$0")/../src-tauri"
cargo fmt --check
cargo clippy --all-targets --all-features --locked -- -D warnings
cargo test --locked
