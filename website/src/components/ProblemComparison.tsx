import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { Lang } from '../lib/gtwrLinter';

export function ProblemComparison({ lang }: { lang: Lang }) {
  const vibePoints =
    lang === 'es'
      ? [
          'Prompts largos donde la IA asume decisiones de negocio y arquitectura en silencio.',
          'Requisitos ambiguos ("que sea rápido y seguro") imposibles de comprobar objetivamente.',
          'Módulos acoplados que funcionan aislados con mocks pero rompen al integrarse.',
          'El usuario descubre al final que el software no resolvía la necesidad real.',
        ]
      : [
          'Sprawling prompts where the LLM silently invents product and architecture scope.',
          'Ambiguous wishes ("make it fast and secure") impossible to verify objectively.',
          'Coupled modules passing mocked unit checks that break across service boundaries.',
          'Stakeholders only discover at handoff that the app solved the wrong problem.',
        ];

  const vBlueprintPoints =
    lang === 'es'
      ? [
          'ConOps acota la frontera exacta del System of Interest antes de tocar una línea.',
          'Linter INCOSE GtWR v4 transforma necesidades en requisitos atómicos medibles (R1–R35).',
          'Matriz N² (IFC-*) y átomos ELM-* permiten implementar e integrar pieza a pieza.',
          'Hojas VCS-* + RVTM y Validación VAL-* prueban "¿lo hicimos bien?" y "¿era lo correcto?".',
        ]
      : [
          'ConOps locks the exact System of Interest boundary before a single file is generated.',
          'INCOSE GtWR v4 linter turns wishes into singular, measurable "shall" obligations.',
          'N² Interface contracts (IFC-*) and atomic ELM-* specs isolate implementation & integration.',
          'VCS-* sheets + RVTM + VAL-* drills prove both "built right" and "built the right thing".',
        ];

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-10 max-w-3xl">
        <div className="font-mono text-xs font-semibold uppercase tracking-wider text-violet-400">
          {lang === 'es' ? 'El Problema Central de la Programación con IA' : 'The Core AI Engineering Bottleneck'}
        </div>
        <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
          {lang === 'es'
            ? 'Generar código es fácil. Verificar que cumple la idea original es lo difícil.'
            : 'Writing code is easy for AI. Proving it satisfies the original mission is the hard part.'}
        </h2>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-rose-500/20 bg-[#111118] p-6 sm:p-7">
          <div className="mb-4 flex items-center gap-2.5 text-rose-400">
            <AlertTriangle className="h-5 w-5" />
            <h3 className="font-display text-lg font-semibold text-white">
              {lang === 'es' ? 'Prompt-and-Pray ("Vibe Coding")' : 'Prompt-and-Pray ("Vibe Coding")'}
            </h3>
          </div>
          <ul className="space-y-3 text-sm leading-relaxed text-zinc-300">
            {vibePoints.map((pt, i) => (
              <li key={i} className="flex gap-2.5">
                <span className="mt-1 font-mono text-xs text-rose-400">✗</span>
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-emerald-500/25 bg-[#111118] p-6 sm:p-7">
          <div className="mb-4 flex items-center gap-2.5 text-emerald-400">
            <CheckCircle2 className="h-5 w-5" />
            <h3 className="font-display text-lg font-semibold text-white">
              {lang === 'es' ? 'V-Blueprint (INCOSE + Modelo en V)' : 'V-Blueprint (INCOSE + V-Model)'}
            </h3>
          </div>
          <ul className="space-y-3 text-sm leading-relaxed text-zinc-200">
            {vBlueprintPoints.map((pt, i) => (
              <li key={i} className="flex gap-2.5">
                <span className="mt-1 font-mono text-xs text-emerald-400">✓</span>
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
