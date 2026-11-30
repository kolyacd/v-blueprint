# Contributing to V-Blueprint

Thank you for helping improve **V-Blueprint** — an open-source Systems Engineering workflow for AI-assisted software development.

## Core Principles

1. **100% Original Authorship**: All documentation, diagrams, skills, templates, and rule explanations must be originally written. Reference standards conceptually (INCOSE Systems Engineering Handbook 5th Ed., ISO/IEC/IEEE 15288:2023, INCOSE Guide to Writing Requirements v4, NASA/SP-2011-6128), never copy third-party copyrighted text or figures verbatim.
2. **Traceability & Determinism**: Keep CLI checks deterministic and zero-dependency in `packages/create-v-blueprint` so any Node 18+ codebase can run `lint`, `trace`, and `gate` offline and in CI.
3. **Bilingual Clarity**: Keep website content synchronized between Spanish (`es`) and English (`en`).

## Areas for Contribution

- **Agent Skills (`packages/create-v-blueprint/skills/`)**: Improve progressive-disclosure `SKILL.md` prompts or add support for new AI coding tool adapters.
- **GtWR Linter Rules (`packages/create-v-blueprint/src/engine/gtwr-rules.mjs`)**: Add deterministic checks with zero false positives on well-formed atomic requirements, accompanied by unit tests.
- **Documentation & Examples (`website/` & `examples/`)**: Add domain-specific worked examples (IoT, fintech, API platforms, embedded software).

## Development & Verification

```bash
# Install website dependencies
pnpm install

# Run CLI & engine unit tests + verify worked example
pnpm test

# Typecheck and build the documentation website
pnpm --filter @v-blueprint/website exec tsc --noEmit
pnpm run build:web
```
