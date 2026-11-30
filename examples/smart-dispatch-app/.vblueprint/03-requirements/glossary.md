---
id: GLOSSARY-001
project: "PulseOps"
---

# Project Ontology & Data Dictionary — PulseOps

| Canonical Term | Definition | Units / Format |
|---|---|---|
| `IntakeAPI` | Boundary HTTP ingestion subsystem (`ARC-001`) | HTTPS JSON |
| `RoutingEngine` | Deterministic assignment & SLA calculation subsystem (`ARC-002`) | Node.js module |
| `NotificationBroker` | Outbound delivery & retry queue subsystem (`ARC-003`) | Async queue |
| `AuditLedger` | Append-only SHA-256 chained event store (`ARC-004`) | SQLite / JSONL |
| `IncidentPayload` | Inbound webhook JSON body with `idempotency_key`, `severity`, `service` | JSON |
