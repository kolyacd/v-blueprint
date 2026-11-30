---
id: RISK-001
project: "PulseOps"
---

# Technical Risk Register — PulseOps

| Risk ID | Statement | Likelihood | Impact | Mitigation | Status |
|---|---|---|---|---|---|
| `RSK-001` | If upstream Slack rate-limits bursts during cascading outages, then `SYS-004` queue backlog grows. | Medium | Medium | Token-bucket rate limiter + persistent outbox retry in `ELM-004`. | Mitigated |
| `RSK-002` | If shift calendar timezone offsets are misconfigured, then `SYS-003` routes to off-duty engineer. | Low | High | Canonical UTC storage + deterministic shift unit suite in `ELM-003`. | Mitigated |
