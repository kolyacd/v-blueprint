import { useState } from 'react';
import { ArrowRight, CheckCircle2, Layers } from 'lucide-react';
import { VMODEL_NODES, type VModelNode } from '../data/vmodelData';
import type { Lang } from '../lib/gtwrLinter';

const COORDS: Record<string, { x: number; y: number }> = {
  concept: { x: 128, y: 56 },
  needs: { x: 190, y: 138 },
  requirements: { x: 252, y: 220 },
  architect: { x: 314, y: 302 },
  atomize: { x: 376, y: 384 },
  implement: { x: 490, y: 446 },
  integrate: { x: 666, y: 302 },
  verify: { x: 728, y: 220 },
  validate: { x: 790, y: 138 },
  operate: { x: 852, y: 56 },
};

const BRIDGES = [
  {
    from: 'concept',
    to: 'operate',
    label: { es: 'MOEs & Puerta ORR', en: 'MOEs & ORR Release' },
  },
  {
    from: 'needs',
    to: 'validate',
    label: { es: 'Plan de Validación (VAL)', en: 'Plan Validation (VAL)' },
  },
  {
    from: 'requirements',
    to: 'verify',
    label: { es: 'Criterios V&V (VCS/RVTM)', en: 'V&V Criteria (VCS/RVTM)' },
  },
  {
    from: 'architect',
    to: 'integrate',
    label: { es: 'Contratos N² (IFC-*)', en: 'N² Contracts (IFC-*)' },
  },
];

export function InteractiveVModel({ lang }: { lang: Lang }) {
  const [selectedId, setSelectedId] = useState<string>('requirements');
  const active: VModelNode = VMODEL_NODES.find((n) => n.id === selectedId) || VMODEL_NODES[2];

  return (
    <section id="vmodel-explorer" className="border-y border-white/10 bg-[#0C0C12] py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <div className="font-mono text-xs font-semibold uppercase tracking-wider text-cyan-400">
              {lang === 'es' ? 'Arquitectura del Ciclo de Vida' : 'Lifecycle Architecture'}
            </div>
            <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
              {lang === 'es' ? 'Explorador Interactivo del Modelo en V' : 'Interactive V-Model Explorer'}
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-zinc-400">
              {lang === 'es'
                ? 'Haz clic en cualquier nodo del descenso (descomposición), vértice (implementación) o ascenso (verificación y validación) para inspeccionar su skill, artefactos y puente V&V.'
                : 'Click any node along the descending definition leg, bottom realization vertex, or ascending V&V leg to inspect its skill, artifacts, and horizontal V&V bridge.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-xs font-mono">
            <span className="inline-flex items-center gap-1.5 text-violet-300">
              <span className="h-2.5 w-2.5 rounded-full bg-violet-500" />
              {lang === 'es' ? 'Lado Izq: Descomponer' : 'Left-V: Decompose'}
            </span>
            <span className="inline-flex items-center gap-1.5 text-cyan-300">
              <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" />
              {lang === 'es' ? 'Puentes V&V' : 'V&V Bridges'}
            </span>
            <span className="inline-flex items-center gap-1.5 text-emerald-300">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              {lang === 'es' ? 'Lado Der: Probar' : 'Right-V: Prove'}
            </span>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Interactive SVG Canvas */}
          <div className="rounded-2xl border border-white/10 bg-[#111118] p-3 sm:p-4 lg:col-span-7">
            <svg
              viewBox="0 0 980 500"
              className="h-auto w-full"
              role="img"
              aria-label="Interactive INCOSE V-Model"
            >
              {/* Connecting V spine */}
              <polyline
                points="128,56 190,138 252,220 314,302 376,384 490,446 666,302 728,220 790,138 852,56"
                fill="none"
                stroke="rgba(255,255,255,0.14)"
                strokeWidth="3"
                strokeLinejoin="round"
              />

              {/* Horizontal V&V bridges */}
              {BRIDGES.map((b) => {
                const p1 = COORDS[b.from];
                const p2 = COORDS[b.to];
                const midX = (p1.x + p2.x) / 2;
                const isHighlight = active.id === b.from || active.id === b.to;
                return (
                  <g key={`${b.from}-${b.to}`}>
                    <line
                      x1={p1.x + 88}
                      y1={p1.y}
                      x2={p2.x - 88}
                      y2={p2.y}
                      stroke={isHighlight ? '#22D3EE' : 'rgba(34,211,238,0.28)'}
                      strokeWidth={isHighlight ? 2.2 : 1.3}
                      strokeDasharray="6 5"
                    />
                    <rect
                      x={midX - 88}
                      y={p1.y - 12}
                      width="176"
                      height="24"
                      rx="12"
                      fill="#181822"
                      stroke={isHighlight ? 'rgba(34,211,238,0.75)' : 'rgba(255,255,255,0.1)'}
                    />
                    <text
                      x={midX}
                      y={p1.y + 4}
                      textAnchor="middle"
                      fill={isHighlight ? '#67E8F9' : '#A1A1AA'}
                      fontSize="10.5"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {b.label[lang]}
                    </text>
                  </g>
                );
              })}

              {/* Nodes */}
              {VMODEL_NODES.map((node) => {
                const { x, y } = COORDS[node.id];
                const isSelected = active.id === node.id;
                const isPaired = active.pairedWith === node.id;
                const accent =
                  node.side === 'left'
                    ? '#8B5CF6'
                    : node.side === 'bottom'
                      ? '#22D3EE'
                      : '#10B981';

                return (
                  <g
                    key={node.id}
                    onClick={() => setSelectedId(node.id)}
                    className="cursor-pointer"
                    role="button"
                    tabIndex={0}
                  >
                    <rect
                      x={x - 92}
                      y={y - 24}
                      width="184"
                      height="48"
                      rx="10"
                      fill={isSelected ? '#1E1B2E' : '#15151E'}
                      stroke={isSelected ? accent : isPaired ? '#22D3EE' : 'rgba(255,255,255,0.14)'}
                      strokeWidth={isSelected ? 2.4 : isPaired ? 1.8 : 1}
                    />
                    <text
                      x={x - 76}
                      y={y - 4}
                      fill={accent}
                      fontSize="10.5"
                      fontWeight="700"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {node.step} · {node.command}
                    </text>
                    <text
                      x={x - 76}
                      y={y + 13}
                      fill="#F4F4F5"
                      fontSize="11.5"
                      fontWeight="600"
                      fontFamily="Inter, sans-serif"
                    >
                      {node.title[lang]}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Synchronized Stage Inspector */}
          <div className="flex flex-col justify-between rounded-2xl border border-white/12 bg-[#111118] p-6 lg:col-span-5">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-violet-500/30 bg-violet-500/10 px-2.5 py-1 font-mono text-xs text-violet-300">
                  <Layers className="h-3.5 w-3.5" />
                  {active.step} · {active.command}
                </span>
                <span className="rounded-md border border-white/10 bg-[#181822] px-2.5 py-1 font-mono text-[11px] text-emerald-300">
                  Gate: {active.gate} · {active.baseline}
                </span>
              </div>

              <h3 className="mt-4 font-display text-2xl font-bold text-white">{active.title[lang]}</h3>
              <div className="mt-1 font-mono text-xs text-cyan-400">{active.isoProcess[lang]}</div>

              <div className="mt-4 rounded-xl border border-cyan-500/20 bg-cyan-500/5 px-4 py-3 text-xs font-medium text-cyan-200">
                {active.question[lang]}
              </div>

              <p className="mt-4 text-sm leading-relaxed text-zinc-300">{active.summary[lang]}</p>

              <div className="mt-5">
                <div className="mb-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                  {lang === 'es' ? 'Artefactos en repositorio' : 'Repository Artifacts'}
                </div>
                <div className="flex flex-wrap gap-2">
                  {active.artifacts.map((art) => (
                    <span
                      key={art}
                      className="rounded-md border border-white/10 bg-[#181822] px-2.5 py-1 font-mono text-xs text-zinc-200"
                    >
                      {art}
                    </span>
                  ))}
                </div>
              </div>

              <pre className="mt-5 whitespace-pre-wrap break-words rounded-xl border border-white/10 bg-[#0A0A0F] p-3.5 font-mono text-[11px] leading-relaxed text-zinc-300">
                <code>{active.snippet}</code>
              </pre>
            </div>

            {active.pairedWith && (
              <button
                type="button"
                onClick={() => setSelectedId(active.pairedWith!)}
                className="mt-5 inline-flex items-center justify-between rounded-xl border border-white/10 bg-[#181822] px-4 py-2.5 text-xs font-medium text-cyan-300 transition hover:border-cyan-400/50 hover:text-white"
              >
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  {lang === 'es' ? 'Saltar a su etapa pareja en V:' : 'Jump to paired V-stage:'}{' '}
                  <strong className="font-mono">{active.pairedWith.toUpperCase()}</strong>
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
