import { useState } from 'react';
import { SKILLS_DATA, type SkillPhase } from '../data/skillsData';
import type { Lang } from '../lib/gtwrLinter';

const FILTERS: { id: 'all' | SkillPhase; label: { es: string; en: string } }[] = [
  { id: 'all', label: { es: 'Todos (13)', en: 'All (13)' } },
  { id: 'left', label: { es: 'Lado Izq · Definición', en: 'Left-V · Definition' } },
  { id: 'build', label: { es: 'Construcción e Integración', en: 'Build & Integrate' } },
  { id: 'right', label: { es: 'Lado Der · V&V', en: 'Right-V · V&V' } },
  { id: 'governance', label: { es: 'Trazabilidad y Legacy', en: 'Traceability & Legacy' } },
];

export function SkillsGrid({ lang }: { lang: Lang }) {
  const [filter, setFilter] = useState<'all' | SkillPhase>('all');
  const visible = filter === 'all' ? SKILLS_DATA : SKILLS_DATA.filter((s) => s.phase === filter);

  return (
    <section id="skills-grid" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <div className="font-mono text-xs font-semibold uppercase tracking-wider text-violet-400">
            Progressive Disclosure Skills
          </div>
          <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
            {lang === 'es' ? '13 Skills Ejecutables para tu Agente de IA' : '13 Executable Agent Skills'}
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-zinc-400">
            {lang === 'es'
              ? 'Cada comando slash carga instrucciones concretas y actualiza artefactos deterministas sin saturar la ventana de contexto.'
              : 'Each slash command loads phase-specific engineering discipline and updates durable repository files without bloating context.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                filter === f.id
                  ? 'border-violet-500/50 bg-violet-500/15 text-violet-200'
                  : 'border-white/10 bg-[#111118] text-zinc-400 hover:text-white'
              }`}
            >
              {f.label[lang]}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((skill) => (
          <div
            key={skill.id}
            className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#111118] p-5 transition hover:border-violet-500/40 hover:bg-[#15151F]"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <code className="rounded-md border border-cyan-500/25 bg-cyan-500/10 px-2 py-0.5 text-xs font-semibold text-cyan-300">
                  {skill.command}
                </code>
                <span className="font-mono text-[10px] text-zinc-400">{skill.badge}</span>
              </div>
              <h3 className="mt-3 font-display text-lg font-semibold text-white">{skill.title[lang]}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{skill.description[lang]}</p>
            </div>
            <div className="mt-4 border-t border-white/8 pt-3 font-mono text-[11px] text-zinc-400">
              → <span className="text-zinc-200">{skill.output}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
