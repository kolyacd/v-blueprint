---
name: v-trace
description: Audit bidirectional traceability across ConOps -> STK -> SYS -> ARC/IFC -> ELM -> VCS -> VAL and fix orphans, unallocated specs, or GtWR quality violations.
stage: cross-cutting
baseline: Digital Thread
gate: All Gates
---

# `/v-trace` — Bidirectional Digital Thread Audit

Eliminate orphan requirements, silent scope drift, and untested modules across `.vblueprint/`.

## Steps

1. Run `v-blueprint lint --dir .` and inspect any `FAIL` or `WARN` findings.
2. Run `v-blueprint trace --dir . --write` and inspect any:
   - **Orphan `SYS-*`** (missing `parent_id` linking to `STK-*`)
   - **Unallocated `SYS-*`** (no atomic `ELM-*` implements it)
   - **Unverified `SYS-*`** (missing `VCS-*` with `status: passed` + `evidence`)
   - **Unvalidated `STK-*`** (missing `VAL-*` with `status: passed`)
   - **Broken Links** (dangling references to deleted or renamed IDs)
3. Repair broken links or split non-atomic requirements, then re-run `lint` and `trace` until clean.
