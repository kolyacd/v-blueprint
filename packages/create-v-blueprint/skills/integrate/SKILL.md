---
name: v-integrate
description: Progressively assemble implemented ELM-* elements into ARC-* subsystems and test every N² interface contract (IFC-*) end-to-end.
stage: 07-integration
baseline: FBL (assembly)
gate: Integration Readiness
---

# `/v-integrate` — Progressive Integration & Interface Checks

Prove that individually verified atomic modules actually interoperate correctly across subsystem boundaries (`IFC-*`).

## Steps

1. Read `.vblueprint/04-architecture/interfaces-n2.md` and check all `ELM-*` modules marked `implemented`.
2. Choose an integration order (bottom-up dependency order or critical vertical slice).
3. Write and run integration tests validating each `IFC-*` contract:
   - Serialization/schema conformance, error propagation, timeouts, auth boundaries, and idempotency.
4. Record integration test command results so `/v-verify` can attach them as objective evidence.
5. Suggest running `/v-verify` once subsystem integration passes.
