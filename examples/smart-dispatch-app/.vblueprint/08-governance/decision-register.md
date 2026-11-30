---
id: ADR-LOG-001
project: "PulseOps"
---

# Architecture Decision Register — PulseOps

| ADR ID | Decision | Alternatives | Rationale | Linked IDs |
|---|---|---|---|---|
| `ADR-001` | Separate `ARC-001` Intake from `ARC-003` Delivery via persistent transactional outbox | Synchronous webhook-to-Slack forwarding | Preserves `150 ms` intake latency during external gateway outages | `SYS-001`, `SYS-004`, `IFC-003` |
| `ADR-002` | Hash-chained append-only audit log in `ARC-004` | Plain mutable DB log rows | Guarantees post-incident tamper detection without external ledger vendor | `SYS-006`, `IFC-004` |
