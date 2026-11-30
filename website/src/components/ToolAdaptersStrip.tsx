import { useState } from 'react';
import { FolderTree, FileText, Cpu } from 'lucide-react';
import type { Lang } from '../lib/gtwrLinter';

const ADAPTERS = [
  { name: 'Claude Code', path: '.claude/skills/v-*/SKILL.md + CLAUDE.md' },
  { name: 'Google Antigravity', path: '.agent/skills/v-*/SKILL.md' },
  { name: 'OpenAI Codex', path: '.codex/skills/v-*/SKILL.md + AGENTS.md' },
  { name: 'GitHub Copilot', path: '.github/prompts/v-*.prompt.md' },
  { name: 'OpenCode', path: '.opencode/skills/v-*/SKILL.md' },
];

const REPO_TREE = [
  {
    path: '.vblueprint/01-concept/conops.md',
    role: {
      es: 'Define la misión, modos (Normal/Degraded/Recovery) y frontera exacta del sistema.',
      en: 'Defines mission problem, operational modes, and exact System of Interest boundary.',
    },
  },
  {
    path: '.vblueprint/02-needs/STK-*.md',
    role: {
      es: 'Necesidades operativas de stakeholders y criterios iniciales de validación.',
      en: 'Solution-free stakeholder expectations paired with upfront validation criteria.',
    },
  },
  {
    path: '.vblueprint/03-requirements/SYS-*.md',
    role: {
      es: 'Obligaciones atómicas verificables auditadas automáticamente por v-blueprint lint.',
      en: 'Atomic verifiable obligations linted automatically against INCOSE GtWR v4.',
    },
  },
  {
    path: '.vblueprint/04-architecture/interfaces-n2.md',
    role: {
      es: 'Subsistemas ARC-* (7±2) y matriz N² con contratos de interfaz IFC-*.',
      en: 'ARC-* subsystems (7±2) and peer N² interface contract matrix (IFC-*).',
    },
  },
  {
    path: '.vblueprint/05-atomic/ELM-*.md',
    role: {
      es: 'Átomos de diseño implementables en un único diff limpio con contrato de caja negra.',
      en: 'Single-diff atomic design units with exact black-box input/output contracts.',
    },
  },
  {
    path: '.vblueprint/06-verification/VCS-*.md + rvtm.md',
    role: {
      es: 'Hojas de Cumplimiento estilo NASA/CHSR y matriz RVTM generada por CLI.',
      en: 'NASA-inspired Verification Compliance Sheets and CLI-generated RVTM matrix.',
    },
  },
  {
    path: '.vblueprint/07-validation/VAL-*.md',
    role: {
      es: 'Evidencia de escenarios reales demostrando que construimos el sistema correcto.',
      en: 'Live operational drill evidence proving we built the right system.',
    },
  },
  {
    path: '.vblueprint/08-governance/gates-log.md',
    role: {
      es: 'Registro de puertas SRR -> PDR -> CDR -> SVR -> ORR, riesgos y ADRs.',
      en: 'Stage Gate sign-offs (SRR -> ORR), technical risk register, and ADRs.',
    },
  },
];

export function ToolAdaptersStrip({ lang }: { lang: Lang }) {
  const [selectedIdx, setSelectedIdx] = useState(0);

  return (
    <section id="adapters-install" className="border-t border-white/10 bg-[#0C0C12] py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="font-mono text-xs font-semibold uppercase tracking-wider text-cyan-400">
              {lang === 'es' ? 'Compatible con tu Stack de IA' : 'Works With Your AI Coding Stack'}
            </div>
            <h2 className="mt-2 font-display text-3xl font-bold text-white">
              {lang === 'es'
                ? 'Un núcleo único en archivos. Múltiples adaptadores.'
                : 'One file-backed truth. Multi-agent adapters.'}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400">
              {lang === 'es'
                ? 'Al ejecutar v-blueprint init, el manifest (.vblueprint/.state/manifest.json) controla checksums e inyecta exactamente el formato nativo de cada asistente.'
                : 'Running v-blueprint init writes .vblueprint/.state/manifest.json with SHA-256 tracking and injects native skill directories for your selected assistants.'}
            </p>

            <div className="mt-6 space-y-2.5">
              {ADAPTERS.map((ad) => (
                <div
                  key={ad.name}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-[#111118] px-4 py-2.5"
                >
                  <div className="flex items-center gap-2.5 text-sm font-medium text-white">
                    <Cpu className="h-4 w-4 text-violet-400" />
                    <span>{ad.name}</span>
                  </div>
                  <code className="font-mono text-[11px] text-zinc-400">{ad.path}</code>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/12 bg-[#111118] p-6 lg:col-span-7">
            <div className="mb-4 flex items-center gap-2 border-b border-white/10 pb-3">
              <FolderTree className="h-4 w-4 text-emerald-400" />
              <span className="font-display text-sm font-semibold text-white">
                {lang === 'es' ? 'Arquitectura de Directorio .vblueprint/' : 'Durable .vblueprint/ Workspace Layout'}
              </span>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {REPO_TREE.map((item, idx) => (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left font-mono text-[11.5px] transition ${
                    selectedIdx === idx
                      ? 'border-violet-500/50 bg-violet-500/15 text-violet-200'
                      : 'border-white/8 bg-[#15151E] text-zinc-300 hover:border-white/20'
                  }`}
                >
                  <FileText className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                  <span className="truncate">{item.path}</span>
                </button>
              ))}
            </div>

            <div className="mt-5 rounded-xl border border-cyan-500/25 bg-[#09090E] p-4">
              <div className="font-mono text-xs font-semibold text-cyan-300">
                {REPO_TREE[selectedIdx].path}
              </div>
              <p className="mt-1.5 text-sm text-zinc-300">{REPO_TREE[selectedIdx].role[lang]}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
