---
id: RISK-001
project: "__PROJECT_NAME__"
---

# Technical Risk Register

Use `If <condition>, then <consequence>, affecting <requirement/need>`.

| Risk ID | Statement | Likelihood | Impact | Mitigation | Status |
|---|---|---|---|---|---|
| `RSK-001` | If upstream dependency latency spikes above 200 ms, then `SYS-001` misses SLA. | Medium | High | Bound external calls with circuit breaker & local write-ahead log. | Open |
