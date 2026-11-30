---
id: N2-001
project: "PulseOps"
---

# N² Interface Matrix (`IFC-*`) — PulseOps

| Interface ID | Producer | Consumer | Contract & Schema | Error Semantics | Budget |
|---|---|---|---|---|---|
| `IFC-001` | Upstream Webhook | `ARC-001` | `POST /v1/incidents` with Bearer JWT + JSON `IncidentPayload` | `401` invalid token; `422` schema error | `<= 150 ms` |
| `IFC-002` | `ARC-001` | `ARC-002` | Internal event `IncidentAccepted { incidentId, service, severity }` | Dead-letter on malformed internal DTO | `<= 50 ms` |
| `IFC-003` | `ARC-002` | `ARC-003` | Command `DispatchCommand { incidentId, responderId, slaDeadlineUtc }` | Persistent outbox write if broker busy | `<= 250 ms` |
| `IFC-004` | `ARC-001` / `ARC-002` / `ARC-003` | `ARC-004` | Append record `AuditEntry { seq, prevHash, actor, action, utcTs }` | Synchronous fsync or transactional insert | `<= 25 ms` |
