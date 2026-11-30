---
id: CONOPS-001
project: "__PROJECT_NAME__"
baseline: CBL
status: draft
---

# Concept of Operations (ConOps) — __PROJECT_NAME__

## 1. Mission & Problem Statement

Describe the core problem this software system solves, who suffers from it today, and the measurable outcomes expected after release.

## 2. System of Interest (SoI) Boundary

- **Inside System Boundary**: Components owned and built by `__PROJECT_NAME__`.
- **Interfacing External Systems**: Third-party APIs, identity providers, databases, or notification gateways outside our boundary.

## 3. Operational Modes

| Mode | Description | Entry Condition | Exit Condition |
|---|---|---|---|
| Normal | Standard operation under expected load | Deployment healthy | Maintenance or fault |
| Degraded | Core capability preserved when an external dependency fails | External timeout/outage | Health check restored |
| Recovery | Replay queued state and reconcile consistency | Dependency restored | Queue drained |

## 4. Measures of Effectiveness (MOEs)

- **MOE-1**: Define the primary stakeholder outcome metric and target bound.
