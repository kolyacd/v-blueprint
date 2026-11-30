---
id: CONOPS-001
project: "PulseOps"
baseline: CBL
status: baselined
---

# Concept of Operations (ConOps) — PulseOps Smart Incident Dispatch

## 1. Raw Idea -> Mission Problem Statement

Teams running critical operations receive incident alerts from monitoring tools, webhooks, and customer tickets, yet responders waste precious minutes figuring out who is on-call and whether SLA timers were breached. **PulseOps** provides a deterministic incident routing, SLA tracking, and tamper-evident audit system where every dispatch decision is traceable and verified.

## 2. System of Interest (SoI) Boundary

- **Inside PulseOps Boundary**:
  - `ARC-001` Intake API (schema validation, deduplication, auth enforcement)
  - `ARC-002` Routing Engine (deterministic skill/on-call assignment, SLA timer scheduling)
  - `ARC-003` Notification Broker (multi-channel alert delivery + retry queue)
  - `ARC-004` Audit Ledger (append-only hash-chained dispatch history)
- **External Interfacing Systems**:
  - Upstream Monitoring Webhooks (Prometheus, Grafana, Datadog)
  - External Notification Gateways (Slack Webhook API, Email/SMTP Gateway)
  - Identity Provider (OIDC JWT Issuer)

## 3. Operational Modes

| Mode | Description | Entry Condition |
|---|---|---|
| Normal | Sub-second ingestion, routing, and live Slack/SMTP dispatch | All gateways healthy |
| Degraded | Intake and local queuing stay active while notification gateway is offline | Notification HTTP 5xx > 3 consecutive attempts |
| Recovery | Replays buffered dispatches in chronological order after gateway recovery | Gateway health check green for 30 s |

## 4. Measures of Effectiveness (MOEs)

- **MOE-1**: Median time from incident webhook arrival to assigned responder notification `<= 3 seconds`.
- **MOE-2**: Zero silently dropped high-severity incidents across upstream notification outages.
