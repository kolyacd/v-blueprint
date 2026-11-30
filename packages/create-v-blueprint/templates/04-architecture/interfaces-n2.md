---
id: N2-001
project: "__PROJECT_NAME__"
---

# N² Interface Matrix & Interface Control Definitions (`IFC-*`)

Define every data, control, and error boundary contract between `ARC-*` subsystems and external systems.

| Interface ID | Producer | Consumer | Protocol / Schema | Error Handling | Latency Budget |
|---|---|---|---|---|---|
| `IFC-001` | External Client | `ARC-001` | HTTPS JSON DTO | HTTP 400 structured validation error | `<= 200 ms` |
