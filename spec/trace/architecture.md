# Architecture

## Record an event
1. UI (`record-event-dialog`) picks a type from `availableByModule(stage)`, renders fields from the registry,
   previews `nextStage` + `evaluateRules` live (same pure functions as the server).
2. `events.create` (writerProcedure) → `recordEvent` → **Serializable tx** with retry:
   idempotency lookup → load animal in **write scope** (custodian only) → `appendEvent` engine.
3. `appendEvent(tx, …)`: validates payload (Zod from registry), resolves custody receiver, evaluates rules
   (blocking errors → `TRACE_RULE_VIOLATION` 422 + details), computes `hash` and `head`, advances the animal
   with an optimistic guard (`eventCount`, `chainHead`), inserts the event, creates `Package` on PACKAGING.
4. After the response: `after(() => anchorPending())`. No network I/O inside the DB transaction.

## Anchor (outbox)
`anchorPending` takes animals with `PENDING|FAILED` events; per animal: read `Asset` → register if missing →
append events in index order. On-chain `index == event_count` makes retries safe; if on-chain count is
ahead (crash after send), rows are reconciled as `ANCHORED`.

## Verify
Public page returns event hashes (payload private fields stripped). Browser replays
`genesis → head` with Web Crypto and compares against the stored head and against the on-chain `Asset.head`
over the first `event_count` hashes.

## Access
- Layout gate (`(app)/layout.tsx`) + procedures (`memberProcedure` → `writerProcedure`/`managerProcedure`).
- Viewer resolved from DB each request (`resolveViewer`) — never from input.
- `src/server/trace/access.ts`: read = custodian ∪ origin ∪ orgs that recorded an event; write = custodian.
  Out of scope ⇒ 404.
