# Verification

| Check | How | Status |
|---|---|---|
| Rust program compiles + unit tests | `cargo test -p tlachia` | ✅ 3 passed |
| Hash compatibility TS ↔ Rust | shared vector in `lib.rs::matches_web_app_vector` (computed from `src/lib/trace/hash.ts`) | ✅ |
| i18n parity es/en + registry coverage | script over `messages/*.json` and `forms.ts` | ✅ |
| Anchor integration tests | `anchor test` (`blockchain/tests/tlachia.ts`) | ⏳ requires Solana CLI + Anchor |
| Web typecheck / lint | `pnpm typecheck && pnpm lint` | ⏳ requires `pnpm install` |
| DB schema | `pnpm db:migrate` | ⏳ user-run |

Not proven by the above: runtime behavior against a real DB, concurrency under load, RPC failure modes.
