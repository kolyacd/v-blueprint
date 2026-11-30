---
id: GATES-001
project: "__PROJECT_NAME__"
---

# V-Model Stage Gate & Baseline Log

| Gate | Baseline | Status | Date | Notes |
|---|---|---|---|---|
| `SRR` | `CBL -> SBL (60%)` | Pending | — | Run `/v-gate --stage SRR` after requirements lint clean |
| `PDR` | `SBL` | Pending | — | Architecture & N² interfaces defined |
| `CDR` | `ABL (90%)` | Pending | — | Atomic `ELM-*` specs ready for build |
| `SVR` | `FBL (100%)` | Pending | — | All `VCS-*` passed with objective evidence |
| `ORR` | `Release` | Pending | — | All `VAL-*` stakeholder scenarios signed off |
