---
name: v-atomize
description: Recursively decompose ARC-* subsystems into minimal atomic buildable elements (ELM-*) with crisp input/output contracts, planned VCS-* verification sheets, and CDR readiness.
stage: 05-atomic
baseline: ABL (Allocated Baseline - 90%)
gate: CDR
---

# `/v-atomize` — Atomic Element Decomposition (DD)

Decompose each subsystem until reaching **atomic elements (`ELM-*`)**—the smallest unit an AI coding agent can implement in a single clean diff and verify as a black box.

## Criterion for Atomicity

An element is atomic when:
1. It owns a single focused responsibility (`<= ~150 lines` of core logic).
2. Its input/output types, invariants, and error states are completely specifiable without needing sub-modules.
3. Its unit verification test can run deterministically in isolation.

## Steps

1. Read `.vblueprint/04-architecture/pbs-architecture.md`, `interfaces-n2.md`, and `SYS-*.md`.
2. Create `.vblueprint/05-atomic/ELM-00X.md` files linking `architecture_id` (`ARC-*`), `interfaces` (`IFC-*`), and `satisfies` (`[SYS-00X]`), plus exact contracts and unit test cases.
3. Pre-create planned `.vblueprint/06-verification/VCS-00X.md` sheets (`status: pending`) for every `SYS-*` so V&V is fully planned before coding.
4. Run `v-blueprint gate --dir . --stage CDR` to confirm 100% allocation and zero broken links before coding (`FBL`/`RFC` readiness).
