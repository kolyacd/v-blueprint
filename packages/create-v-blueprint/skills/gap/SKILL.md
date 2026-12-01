---
name: v-gap
description: Convert a Reverse-V gap report (reverse-gap-report.md) into prioritized atomic SYS-* requirements, ELM-* decomposition tasks, and VCS-* test targets to close the gap toward the original mission.
stage: remediation
baseline: Gap Backlog -> SBL/ABL
gate: SRR / CDR
---

# `/v-gap` — Mission-Gap Closure Backlog

Turn the findings of `/v-adopt` (`08-governance/reverse-gap-report.md`) into an incremental, verifiable V-Model roadmap without breaking working legacy behavior.

## Steps

1. Read `.vblueprint/08-governance/reverse-gap-report.md` and run `v-blueprint trace --dir .`.
2. For each `[MISSING INTENT]` goal:
   - Ensure a parent `STK-*` need exists in `02-needs/`.
   - Derive atomic GtWR-clean `SYS-*` requirements in `03-requirements/` and verify with `v-blueprint lint --dir .`.
   - Decompose into new or updated `ELM-*` specs in `05-atomic/`.
   - Treat `[KEYWORD EVIDENCE]` goals as unconfirmed until a `VCS-*` proves them.
3. For each `[FAILED VERIFICATION]` requirement: read the sheet's evidence, fix the code or the requirement, then re-run `/v-verify`.
   For each `[UNVERIFIED]` requirement: create or complete its `VCS-*` sheet and run `/v-verify`.
   For each `[UNVALIDATED]` need: plan a `VAL-*` record and run `/v-validate`.
4. For each `[UNTESTED]` blind spot:
   - Pre-create a `VCS-*` compliance sheet in `06-verification/` specifying objective tests or inspections.
5. For each `[NON-ATOMIC >300 LOC]` monolith hotspot:
   - Plan safe incremental extraction into bounded `ELM-*` units preserving existing `IFC-*` contracts.
6. Loop through `/v-implement` -> `/v-integrate` -> `/v-verify` -> `/v-validate` until `v-blueprint gate --dir .` passes `ORR`.
