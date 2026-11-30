---
name: v-gate
description: Conduct a formal V-Model Stage Gate review (SRR, PDR, CDR, SVR, ORR), verify risks and ADRs, and log baseline sign-off in .vblueprint/08-governance/gates-log.md.
stage: governance
baseline: Baseline Freeze
gate: SRR | PDR | CDR | SVR | ORR
---

# `/v-gate` — Technical Stage Gate & Baseline Freeze

Formalize readiness before advancing to expensive downstream phases (design, implementation, release).

## Steps

1. Run `v-blueprint gate --dir .` (or pass `--stage SRR|PDR|CDR|SVR|ORR`).
2. Review `.vblueprint/08-governance/risk-register.md` and `decision-register.md` for unmitigated high risks.
3. If all automated gate checks pass and risks are mitigated, record the baseline sign-off entry in `.vblueprint/08-governance/gates-log.md` with date, gate name, baseline tag, and commit/tag note.
4. If any check is `[BLOCKED]`, report the exact missing artifacts or failing requirements instead of bypassing the gate.
