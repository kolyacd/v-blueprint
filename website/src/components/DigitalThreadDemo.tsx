import { useState } from 'react';
import { GitCommitHorizontal, ShieldCheck } from 'lucide-react';
import { DIGITAL_THREAD_STEPS } from '../data/vmodelData';
import type { Lang } from '../lib/gtwrLinter';

export function DigitalThreadDemo({ lang }: { lang: Lang }) {
  const [stepIdx, setStepIdx] = useState(0);
  const current = DIGITAL_THREAD_STEPS[stepIdx];

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-10 max-w-3xl">
        <div className="font-mono text-xs font-semibold uppercase tracking-wider text-emerald-400">
          {lang === 'es' ? 'Caso Real Trazado (PulseOps)' : 'Live Traced Thread (PulseOps)'}
        </div>
        <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
          {lang === 'es'
            ? 'Del concepto en lenguaje natural a prueba objetiva en 7 saltos trazables'
            : 'From raw natural-language idea to objective verification in 7 traceable hops'}
        </h2>
      </div>

      {/* Stepper pills */}
      <div className="mb-6 flex flex-wrap gap-2">
        {DIGITAL_THREAD_STEPS.map((step, i) => (
          <button
            key={step.id}
            type="button"
            onClick={() => setStepIdx(i)}
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
              i === stepIdx
                ? 'border-cyan-400/60 bg-cyan-500/15 text-white shadow-sm'
                : 'border-white/10 bg-[#111118] text-zinc-400 hover:border-white/20 hover:text-zinc-200'
            }`}
          >
            <span className="font-mono text-[10px] text-cyan-300">{step.badge}</span>
            <span>{step.stage[lang]}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-white/12 bg-[#111118] p-6 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <GitCommitHorizontal className="h-4 w-4 text-violet-400" />
              <span className="font-mono text-xs text-zinc-300">{current.filePath}</span>
            </div>
            <span className="rounded bg-violet-500/15 px-2 py-0.5 font-mono text-[11px] text-violet-300">
              {current.badge}
            </span>
          </div>

          <h3 className="mt-4 font-display text-xl font-bold text-white">{current.title[lang]}</h3>

          <pre className="mt-4 overflow-x-auto rounded-xl border border-white/10 bg-[#0A0A0F] p-4 font-mono text-xs leading-relaxed text-zinc-200">
            <code>{current.excerpt}</code>
          </pre>

          <p className="mt-4 text-sm leading-relaxed text-zinc-300">{current.whyItMatters[lang]}</p>
        </div>

        {/* Live RVTM snapshot */}
        <div className="rounded-2xl border border-white/12 bg-[#111118] p-6 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-zinc-200">
              {lang === 'es' ? 'Matriz RVTM Resultante' : 'Generated RVTM Snapshot'}
            </h3>
            <span className="inline-flex items-center gap-1 font-mono text-xs text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              100% Sealed
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-[11px]">
              <thead>
                <tr className="border-b border-white/10 text-zinc-400">
                  <th className="py-2 pr-2">SYS</th>
                  <th className="py-2 pr-2">STK</th>
                  <th className="py-2 pr-2">ELM</th>
                  <th className="py-2 pr-2">Method</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-zinc-200">
                {[
                  ['SYS-001', 'STK-001', 'ELM-001', 'Test', 'VCS-001 ✓'],
                  ['SYS-002', 'STK-001', 'ELM-002', 'Test', 'VCS-002 ✓'],
                  ['SYS-003', 'STK-001', 'ELM-003', 'Analysis', 'VCS-003 ✓'],
                  ['SYS-004', 'STK-002', 'ELM-004', 'Demo', 'VCS-004 ✓'],
                  ['SYS-005', 'STK-003', 'ELM-005', 'Inspection', 'VCS-005 ✓'],
                  ['SYS-006', 'STK-003', 'ELM-006', 'Test', 'VCS-006 ✓'],
                ].map((row) => (
                  <tr key={row[0]}>
                    <td className="py-2 pr-2 text-violet-300">{row[0]}</td>
                    <td className="py-2 pr-2 text-zinc-400">{row[1]}</td>
                    <td className="py-2 pr-2 text-cyan-300">{row[2]}</td>
                    <td className="py-2 pr-2 text-zinc-300">{row[3]}</td>
                    <td className="py-2 text-emerald-400">{row[4]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
