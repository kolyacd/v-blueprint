---
name: v-needs
description: Elicit stakeholders, operational scenarios, and structured Stakeholder Needs (STK-*) with upfront Validation criteria in .vblueprint/02-needs/.
stage: 02-needs
baseline: CBL -> SBL
gate: SRR (input)
---

# `/v-needs` — Stakeholder Needs & Validation Planning (SNRD)

Capture *what stakeholders need* in operational terms ("Are we building the right thing?"), strictly keeping solution details out.

## Steps

1. Read `.vblueprint/01-concept/conops.md` and `.vblueprint/02-needs/stakeholders.md`.
2. Update `stakeholders.md` identifying internal and external roles (end users, operators, admins, auditors, interfacing services).
3. For each major capability or quality goal, create `.vblueprint/02-needs/STK-00X.md` with:
   - `id: STK-00X`, `title`, `stakeholder`, `mode`, `priority`, `validation_method` (`Demonstration | Analysis | Operational Trial`), `validation_criteria`, and a single clear need `statement`.
   - Plan **System Validation** upfront: specify exact observable evidence that will prove the need is satisfied (`VAL-00X` target).
4. Run `v-blueprint lint --dir .` to verify every `STK-*` passes initial clarity checks, then suggest `/v-requirements`.
