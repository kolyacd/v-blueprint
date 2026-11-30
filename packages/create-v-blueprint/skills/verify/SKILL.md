---
name: v-verify
description: Execute System Verification ("Did we build it right?"), collect objective evidence into VCS-* Verification Compliance Sheets, and regenerate RVTM via v-blueprint trace --write.
stage: 08-verification
baseline: FBL (Functional/Physical Baseline - 100%)
gate: SVR
---

# `/v-verify` — System Verification & Compliance Evidence (VCS)

Prove objectively that every `SYS-*` requirement meets its `success_criteria` using its declared method (`Test`, `Demonstration`, `Analysis`, `Inspection`).

## Steps

1. Read `.vblueprint/03-requirements/SYS-*.md` and `.vblueprint/06-verification/VCS-*.md`.
2. Execute the actual verification action for each requirement:
   - **Test**: Run automated test suites and record exact command, timestamp, and pass summary.
   - **Analysis**: Run static analysis, complexity/latency math, or benchmark output.
   - **Inspection**: Audit config/code/schema files with concrete line/symbol references.
   - **Demonstration**: Execute live scenario/CLI walkthrough and capture observable output.
3. Update each `VCS-00X.md` with `status: passed` (or `failed` with discrepancy note), `evidence`, and `verified_at`.
4. Run `v-blueprint trace --dir . --write` to update `06-verification/rvtm.md`.
5. Run `v-blueprint gate --dir . --stage SVR` and confirm 100% verification before `/v-validate`.
