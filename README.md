# V-Blueprint

**Open-source INCOSE Systems Engineering & V-Model framework for AI-assisted software development — including Reverse-V legacy adoption.**

- Website: **https://v-blueprint.dev**
- Repository: **https://github.com/kolyacd/v-blueprint**
- License: **MIT**

V-Blueprint translates the engineering discipline used in aerospace, NASA, and high-speed rail—conceptually inspired by the **INCOSE Systems Engineering Handbook (5th Ed.)**, **ISO/IEC/IEEE 15288:2023**, the **INCOSE Guide to Writing Requirements (GtWR v4)**, and **NASA/SP-2011-6128**—into a file-backed workflow, deterministic CLI verifier, 13 progressive-disclosure AI skills, and interactive bilingual documentation hub.

> Writing code is easy for AI coding agents. Decomposing an initial app idea into atomic, unambiguous requirements, locking subsystem interfaces, and proving with objective evidence that the software satisfies what was asked is the hard part.

## The Bidirectional V-Model (Forward & Reverse)

```text
  01 Concept (BMA / ConOps)  =======================  10 Operate & Baseline (ORR)
       \                                                  /
    02 Stakeholder Needs (STK-*)  =================  09 System Validation (VAL-*)
         \           [Plan Validation Left-Side]        /
      03 System Requirements (SYS-*)  ============  08 System Verification (VCS-* / RVTM)
           \         [GtWR Lint + V&V Criteria]       /
        04 Architecture & N² (ARC-* / IFC-*)  ===  07 Progressive Integration (IFC-*)
             \                                      /
          05 Atomize Design (ELM-*)  ============  /
               \                                  /
                +----> 06 Implement Code & Unit Tests ----+

  Reverse-V for Legacy Repos (`v-blueprint adopt`):
  Code & Tests -> As-Built ARC-*/IFC-* -> What It Does Today vs. Original Intent -> /v-gap
```

## Quickstart

Initialize `.vblueprint/` and multi-tool agent skills inside any project directly from GitHub:

```bash
# Run immediately anywhere via npx (no npm registry account required)
npx github:kolyacd/v-blueprint init --tools claude,antigravity,codex,copilot,opencode --yes

# Or install globally once
npm i -g github:kolyacd/v-blueprint
v-blueprint init
```

Supported AI coding assistants:
- **Claude Code** (`.claude/skills/v-*/SKILL.md` + `CLAUDE.md`)
- **Google Antigravity** (`.agent/skills/v-*/SKILL.md`)
- **OpenAI Codex** (`.codex/skills/v-*/SKILL.md` + `AGENTS.md`)
- **GitHub Copilot** (`.github/copilot-instructions.md` + `.github/prompts/v-*.prompt.md`)
- **OpenCode** (`.opencode/skills/v-*/SKILL.md`)

## Legacy App Adoption (Reverse-V)

Working on an older application that drifted from its original purpose or lacks tests? Run `adopt` to walk the V-Model bottom-up:

```bash
npx github:kolyacd/v-blueprint adopt --dir . --intent "Authenticate users, charge Stripe billing, export CSV SLA audit" --write
```

It generates `.vblueprint/08-governance/reverse-gap-report.md` detailing:
1. **What It Does Today (As-Built)**: discovered `ARC-*` subsystems, `IFC-*` HTTP/DB boundaries, and test coverage per module.
2. **Missing vs. Original Intent**: stated goals with zero evidence in code or tests.
3. **Blind Spots & Monolith Hotspots**: untested subsystems and non-atomic files (`> 300 LOC`).
4. **Remediation Path (`/v-gap`)**: exact `SYS-*`, `ELM-*`, and `VCS-*` steps to close the gap safely.

The scan skips dependency and tool folders (`node_modules`, `.venv`, any folder holding a `pyvenv.cfg`, folders ignored by the root or any nested `.gitignore`, ...), generated files and files over 1 MB, and the report lists what it left out under **Excluded from analysis**. Tune the boundary with `--exclude "dir1,dir2"` or scan everything with `--include-ignored`. Intent lines are tagged `[KEYWORD EVIDENCE]` because they are a keyword-overlap heuristic, not proof. If a `.vblueprint/` baseline already exists, the report adds its counts plus `[FAILED VERIFICATION]`, `[UNVERIFIED]` and `[UNVALIDATED]` items for `/v-gap`; the folder-based `ARC-00N` buckets are provisional and are not the baseline's `ARC-*` IDs. Sample files that `init` installed and nobody edited are listed as not counted, and `--write` replaces the two architecture samples with as-built drafts.

### Adopting an existing Laravel + Inertia app

Run both commands from the app root. `init` detects an existing codebase (10 or more non-test source files) and prints brownfield next steps instead of the greenfield `/v-concept` path; with `--json` it also reports `brownfield` and `detectedStack`.

```bash
npx github:kolyacd/v-blueprint init --tools claude --yes
npx github:kolyacd/v-blueprint adopt --dir . --intent "<original purpose>" --write
```

Then run `/v-adopt` and `/v-gap` in your AI assistant.

- **Detected stack**: Laravel, Symfony, Inertia, Livewire, Pest or PHPUnit, Horizon, and Reverb/Pusher WebSockets from `composer.json` (`require` and `require-dev`), test DB from `phpunit.xml`, plus React, Inertia React/Vue, and Tailwind CSS from `package.json`.
- **Ignored**: `bootstrap/cache`, `bootstrap/ssr`, `storage`, `public/build`, `public/vendor`, `public/hot`, and `vendor` in Composer projects, AI/editor tooling folders (`.claude`, `.agents`, `.cursor`, ...), plus plain directory entries from every `.gitignore` in the tree (unless negated with `!`).
- **Tests & interfaces**: `*Test.php` files and anything under a test folder (`tests/`, `test/`, `spec/`, `__tests__/`) are tests, never subsystems. Tests are attributed by class stem, PSR-4 `use App\...` imports, HTTP feature calls (`$this->get()`, Pest `get()`, `actingAs()`, `visit()`), or folder convention (`tests/Unit/Services/*` -> `app/Services`; `Api`, `Controllers`, `Requests`, `Middleware` -> `app/Http`). An HTTP feature test also counts for `routes`, `config`, `bootstrap` and `app/Providers`, which every request boots. Laravel routes, broadcast channels, Eloquent models, queued jobs, and outbound HTTP calls are reported as `IFC-*` interfaces.

## Core Workflow Skills (13)

| Phase | Slash Command | Process / Artifact | Gate / Question Answered |
|---|---|---|---|
| Concept | `/v-concept` | `01-concept/conops.md` | Boundary, mission, operational modes |
| Needs | `/v-needs` | `02-needs/STK-*.md` | Are we defining the right problem? |
| Requirements | `/v-requirements` | `03-requirements/SYS-*.md` | Single, measurable, GtWR-clean `shall` rules |
| Architecture | `/v-architect` | `04-architecture/pbs-architecture.md`, `interfaces-n2.md` | Subsystems (`ARC-*`) & N² contracts (`IFC-*`) |
| Atomize | `/v-atomize` | `05-atomic/ELM-*.md` | Minimal implementable unit specs (`7 ± 2`) |
| Implement | `/v-implement` | Source code + unit tests | Realize one `ELM-*` with traceable IDs |
| Integrate | `/v-integrate` | Interface integration checks | Verify every `IFC-*` boundary contract |
| Verify | `/v-verify` | `06-verification/VCS-*.md`, `rvtm.md` | **Did we build it right?** |
| Validate | `/v-validate` | `07-validation/VAL-*.md` | **Did we build the right thing?** |
| Trace | `/v-trace` | Bidirectional RVTM audit | Zero orphans, 100% digital thread |
| Gate | `/v-gate` | `08-governance/gates-log.md` | Freeze `SRR`, `PDR`, `CDR`, `SVR`, `ORR` |
| Reverse-V | `/v-adopt` | `08-governance/reverse-gap-report.md` | What legacy code does vs. original intent |
| Remediate | `/v-gap` | Prioritized closure backlog | Close missing goals & untested blind spots |

## Deterministic CLI Verification

```bash
v-blueprint status --dir .                      # Telemetry dashboard: V-Model coverage, baselines, gates
v-blueprint adopt --dir . --intent "..." --write # Reverse-V audit & mission-gap report for legacy repos
v-blueprint lint --dir .                        # INCOSE GtWR v4 linter across all STK-* and SYS-* files
v-blueprint trace --dir . --write               # Build RVTM matrix, detect orphans & broken links
v-blueprint gate --dir .                        # Evaluate SRR -> PDR -> CDR -> SVR -> ORR readiness
v-blueprint doctor --dir .                      # Check .vblueprint/ structure & adapter checksums
```

## Self-Hosting Website on Dokploy (`v-blueprint.dev`)

This repository includes a multi-stage production [Dockerfile](./Dockerfile) and SPA [nginx.conf](./nginx.conf):
1. Create an **Application** inside your Dokploy project connected to GitHub repo `kolyacd/v-blueprint` (`main` branch).
2. Choose **Build Type: Dockerfile** (context `/`, port `80`).
3. Add Domain `v-blueprint.dev` with **HTTPS / Let's Encrypt** enabled and point your Hostinger DNS `A` record for `@` (and `www` if desired) to your Hostinger VPS IP.

## Conceptual Attribution

V-Blueprint is an original open-source adaptation inspired conceptually by:
- INCOSE *Systems Engineering Handbook: A Guide for System Life Cycle Processes and Activities* (5th Edition) & ISO/IEC/IEEE 15288:2023
- INCOSE *Guide to Writing Requirements* (v4)
- NASA *Requirement Assurance: A Verification Process* (NASA/SP-2011-6128)
- AI Blueprint (`ai-blueprint.dev`) for file-backed multi-agent workflow ergonomics

## License

MIT — see [LICENSE](./LICENSE).
