---
name: v-validate
description: Execute System Validation ("Did we build the right thing?") against Stakeholder Needs (STK-*) and ConOps operational scenarios, recording VAL-* evidence.
stage: 09-validation
baseline: Release Baseline
gate: ORR
---

# `/v-validate` — Stakeholder Validation & Acceptance

Prove in realistic operational scenarios that the integrated, verified system actually solves the stakeholder problem defined in `01-concept/conops.md` and `02-needs/STK-*.md`.

## Steps

1. Confirm `/v-verify` (`SVR` gate) is green first (`v-blueprint gate --dir . --stage SVR`).
2. Read `.vblueprint/02-needs/STK-*.md` and `conops.md` (including degraded/edge modes).
3. Execute end-to-end operational scenarios as a real user/operator would experience them.
4. Record concrete results in `.vblueprint/07-validation/VAL-00X.md` (`need_id`, `scenario`, `observed_outcome`, `evidence`, `status: passed`).
5. Run `v-blueprint gate --dir . --stage ORR` and `v-blueprint status --dir .`.
