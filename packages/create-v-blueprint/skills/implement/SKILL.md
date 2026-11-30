---
name: v-implement
description: Implement one atomic element (ELM-*) at a time with clean production code, inline requirement traceability tags, and automated unit tests.
stage: 06-realization
baseline: FBL (in progress)
gate: Unit Check
---

# `/v-implement` — Atomic Element Realization

Build software one atomic `ELM-*` specification at a time—never drifting beyond the approved design scope.

## Steps

1. Pick the next unimplemented `.vblueprint/05-atomic/ELM-00X.md` and read its linked `SYS-*.md` and `IFC-*.md` contracts.
2. Check CDR readiness (`v-blueprint gate --dir . --stage CDR` checks allocation & links).
3. Implement ONLY the target module and its automated unit tests:
   - Annotate source module headers or test descriptions with the linked IDs (e.g., `// Implements ELM-002 | Satisfies SYS-002 | Interface IFC-002`).
   - Cover happy paths, boundary tolerances, and failure modes stated in `ELM-00X.md`.
4. Run the unit tests locally and confirm they pass with zero mocks faking the core logic under test.
5. Update `ELM-00X.md` `status: implemented` and `target_files`, then proceed to `/v-integrate` or next `ELM-*`.
