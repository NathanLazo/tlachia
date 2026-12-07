# Tlachia · Solana program

Anchor program that anchors the per-animal hash chain of the web app.

```
genesis = sha256("tlachia/genesis" ‖ tag_hash)
head'   = sha256(head ‖ event_hash)
```

| Account | Seeds | Purpose |
|---|---|---|
| `Registry` | `["registry"]` | Singleton; `authority` manages operators |
| `Operator` | `["operator", signer]` | Relayer allowed to write; bound to an org hash; can be suspended |
| `Asset` | `["asset", tag_hash]` | One per animal: `head`, `event_count`, `stage`, `custodian` |

Instructions: `initialize`, `transfer_authority`, `add_operator`, `set_operator_active`, `register_asset`, `append_event(index, event_hash, next_stage, custodian)`.

Invariants enforced on-chain:
- `index == event_count` → ordered, idempotent appends (replays fail with `IndexMismatch`).
- No stage regression after `SLAUGHTER`; no events after `SOLD`.
- Only active operators write. No PII on-chain (only sha256 digests).

## Toolchain
Rust 1.84 (`rust-toolchain.toml`), Solana CLI 2.1, Anchor 0.31.1 (`avm install 0.31.1`).

## Run
```bash
pnpm install
anchor build && anchor keys sync     # replaces the program id in lib.rs / Anchor.toml
anchor test                          # local validator + tests/tlachia.ts
cargo test -p tlachia                # pure Rust unit tests
```

## Devnet
```bash
solana config set --url devnet && solana airdrop 2
anchor deploy --provider.cluster devnet
ANCHOR_PROVIDER_URL=https://api.devnet.solana.com ANCHOR_WALLET=~/.config/solana/id.json pnpm init:registry
pnpm relayer:new                     # copy SOLANA_RELAYER_SECRET to the web app .env
ANCHOR_PROVIDER_URL=… ANCHOR_WALLET=… pnpm add:operator <relayerPubkey> <platformOrgId>
solana transfer <relayerPubkey> 1 --allow-unfunded-recipient
```
Then set `NEXT_PUBLIC_TLACHIA_PROGRAM_ID` in the web app to the deployed id.
