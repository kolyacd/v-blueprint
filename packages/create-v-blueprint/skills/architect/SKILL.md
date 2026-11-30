---
name: v-architect
description: Define logical and physical subsystems (ARC-*), Product/Functional Breakdown Structures, N² interface contracts (IFC-*), and allocate every SYS-* requirement.
stage: 04-architecture
baseline: ABL (Allocated Baseline - 90% entry)
gate: PDR
---

# `/v-architect` — System Architecture & N² Interfaces (SAD)

Decompose the System of Interest into cohesive subsystems (`ARC-*`) and lock down every boundary contract (`IFC-*`) before implementation.

## Steps

1. Read `.vblueprint/03-requirements/SYS-*.md` and `.vblueprint/04-architecture/pbs-architecture.md`.
2. Define a hierarchical **Product Breakdown Structure (PBS)** respecting the `7 ± 2` cognitive span rule per level, assigning unique IDs (`ARC-001`, `ARC-002`, ...).
3. Update every `SYS-*.md` `allocation` attribute to point to the owning `ARC-*` subsystem(s).
4. Map every interaction between pairs of `ARC-*` subsystems (and external systems) in `.vblueprint/04-architecture/interfaces-n2.md` using explicit contract IDs (`IFC-001`, `IFC-002`, ...) with protocol, payload schema, error modes, and latency budgets.
5. Record major architectural trade-offs in `.vblueprint/08-governance/decision-register.md`.
6. Run `v-blueprint gate --dir . --stage PDR` to verify readiness, then suggest `/v-atomize`.
