---
name: v-requirements
description: Transform Stakeholder Needs (STK-*) into singular, solution-free, verifiable System Requirements (SYS-*) conforming to INCOSE GtWR v4 rules, and run v-blueprint lint.
stage: 03-requirements
baseline: SBL (System Baseline - 60%)
gate: SRR
---

# `/v-requirements` — Atomic System Requirements (SRD)

Translate every `STK-*` need into verifiable technical obligations (`SYS-*`) and define their verification method **before** design or coding begins.

## Mandatory Quality Rules (INCOSE GtWR v4)

- **Pattern (`R1`)**: Start with `The <system/entity> shall ...` or `When <trigger>, the <entity> shall ...`.
- **Singularity (`R18`, `R19`)**: One atomic obligation per `SYS-*` file. Never combine multiple requirements with `and` / `or` after `shall`.
- **Measurability (`R7`, `R34`, `R35`)**: Replace vague words (`fast`, `easy`, `robust`, `immediately`) with numeric bounds and units (`<= 250 ms`, `99.9%`).
- **Verification Left-Side (`R34`)**: Populate `verification_method` (`Test | Demonstration | Analysis | Inspection`), `success_criteria`, `parent_id` (`STK-*`), `rationale`, `owner`, `priority`.

## Steps

1. Read `.vblueprint/02-needs/STK-*.md` and `.vblueprint/03-requirements/glossary.md`.
2. Update `glossary.md` so every entity noun and domain term has one canonical definition.
3. Author `.vblueprint/03-requirements/SYS-00X.md` files covering functional, performance, interface, security, and resilience requirements.
4. Run `v-blueprint lint --dir .` and iterate until `Errors: 0` and average score >= 95.
5. Suggest running `/v-architect` (or `/v-gate --stage SRR` if Concept + Needs + Requirements are frozen).
