---
name: v-adopt
description: Reverse-engineer an existing or legacy repository bottom-up along the Reverse-V, map what the system actually does today vs. its original intent, and emit .vblueprint/08-governance/reverse-gap-report.md.
stage: reverse-onboarding
baseline: As-Built Baseline -> Mission Gap Verdict
gate: Gap Review -> SRR
---

# `/v-adopt` — Reverse-V Legacy Cartography & Intent Gap Analysis

Inspect an existing or legacy codebase bottom-up—starting from real code, routes, and tests—to reconstruct its true **As-Built** architecture and measure how far it drifts from the original product goal.

## Steps

1. Ask the user (or read `README.md` / product docs) for the **Original Purpose / Mission Intent** of the application.
2. Run deterministic cartography:
   ```bash
   v-blueprint adopt --dir . --intent "<original purpose>" --write
   ```
   Add `--exclude "dir1,dir2"` to skip extra folders or `--include-ignored` to scan dependency/ignored folders. Check the report's **Excluded from analysis** line first: it shows the scan boundary.
3. Inspect `.vblueprint/08-governance/reverse-gap-report.md`, `04-architecture/pbs-architecture.md`, and `04-architecture/interfaces-n2.md`.
4. Walk bottom-up along the **Reverse-V**:
   - **Code & Tests -> `ELM-*`**: Document real existing modules in `05-atomic/ELM-*.md` and mark files `> 300 LOC` as refactor targets.
   - **`ARC-*` & `IFC-*`**: Verify discovered subsystems, external APIs, and database boundaries.
   - **As-Built `SYS-*` & `STK-*`**: Express what the software *actually* guarantees today, marking tested capabilities (`VCS-*`) vs. untested blind spots.
   - Treat `[KEYWORD EVIDENCE]` lines as leads, not proof: confirm each one in the code or tests.
   - If a baseline already exists, the report lists its counts and `[FAILED VERIFICATION]`, `[UNVERIFIED]`, `[UNVALIDATED]` items. The folder-based `ARC-00N` buckets are provisional and are not the baseline's `ARC-*` IDs.
5. Present a crisp verdict with three sections:
   - **What It Does Today (Verified vs. Unverified)**
   - **What Is Missing From Original Intent**
   - **Next `/v-gap` Remediation Plan**
