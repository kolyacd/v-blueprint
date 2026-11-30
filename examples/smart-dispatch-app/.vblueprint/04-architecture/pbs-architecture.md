---
id: PBS-001
project: "PulseOps"
baseline: ABL
---

# Product Breakdown Structure (PBS) & Subsystems — PulseOps

PulseOps stays well inside the `7 ± 2` cognitive span limit with 4 top-level subsystems:

| Subsystem ID | Name | Responsibility | Allocated Requirements |
|---|---|---|---|
| `ARC-001` | `IntakeAPI` | Validates bearer auth, enforces `IncidentPayload` schema, deduplicates by `idempotency_key` | `SYS-001`, `SYS-002`, `SYS-005` |
| `ARC-002` | `RoutingEngine` | Computes deterministic primary responder and SLA deadline by severity tier | `SYS-003` |
| `ARC-003` | `NotificationBroker` | Enqueues dispatches and executes bounded exponential retries during outages | `SYS-004` |
| `ARC-004` | `AuditLedger` | Appends immutable SHA-256 hash-chained records for every incident transition | `SYS-006` |
