# Decisions

- **TRACE-D01 — Head-only anchoring.** Store the chain head per animal on Solana instead of every event or a
  Merkle root per batch. Constant rent per animal, O(1) verification of order, no PII on-chain.
- **TRACE-D02 — Hand-rolled Anchor client.** Fixed-size args → manual Borsh; no IDL/codegen in the web runtime.
- **TRACE-D03 — Registry-driven forms.** One definition per event type drives Zod, UI, stage gating and i18n.
- **TRACE-D04 — Rules are pure and shared.** `evaluateRules` runs in the browser (preview) and in the tx (authority).
- **TRACE-D05 — Custody is the write boundary.** Only the current custodian writes; history stays readable.
- **TRACE-D06 — Relayer custody.** The platform relayer signs on-chain; organizations are bound by `org` hash
  in `Operator`. Per-org signers are a future step (same program, more operators).
- **TRACE-D07 — Private fields are hashed, not published.** Drivers, vets, plates are part of the hash but hidden
  from the public page.
