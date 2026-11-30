---
name: v-concept
description: Define the System of Interest (SoI), boundary, external interfacing systems, mission problem, and operational modes in .vblueprint/01-concept/conops.md. Use first when starting from a raw app idea.
stage: 01-concept
baseline: CBL (Concept Baseline)
gate: SRR (input)
---

# `/v-concept` — Concept & Operational Context (BMA)

Transform an unstructured application idea into a bounded System of Interest (SoI) before writing any code or requirements.

## Steps

1. Inspect the workspace `.vblueprint/01-concept/conops.md` and `config.json`.
2. Clarify with the user (or synthesize from the brief):
   - **Problem / Opportunity**: What measurable problem does the software solve?
   - **System of Interest (SoI) Boundary**: What is strictly *inside* our software vs. what lives in external/enabling systems (auth providers, payment gateways, human operators, third-party APIs)?
   - **Operational Modes**: Normal, Degraded/Offline, Maintenance, Recovery.
   - **Measures of Effectiveness (MOEs)**: 2–4 outcome metrics stakeholders care about.
3. Update `.vblueprint/01-concept/conops.md` without specifying premature framework or vendor choices.
4. Summarize the boundary clearly and suggest running `/v-needs` next.
