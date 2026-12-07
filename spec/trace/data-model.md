# Data model

| Entity | Key invariants |
|---|---|
| `Organization` | `kind` decides which hand-offs it can receive |
| `Membership` | `@@unique([userId, organizationId])`; ≥ 1 OWNER per org (service) |
| `Animal` | `earTag` unique (normalized); `tagHash` unique (PDA seed); `chainHead`/`eventCount` mirror the last event |
| `TraceEvent` | immutable; `@@unique([animalId, index])`; `hash` unique; `idempotencyKey` unique; snapshots of org/user names |
| `Package` | `code` unique (public QR); 1:1 with its PACKAGING event |

Chain: `head_i = sha256(head_{i-1} ‖ hash_i)`, `head_{-1} = sha256("tlachia/genesis" ‖ tagHash)`.
Event hash: `sha256(canonicalJson({v:1, tagHash, index, type, stage, nextStage, occurredAt, organizationId, custodianOrgId, payload}))`.
