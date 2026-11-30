import { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Sparkles, Wand2 } from 'lucide-react';
import { LINTER_PRESETS, lintRequirementInteractive, type Lang } from '../lib/gtwrLinter';

export function LiveGtwrLinter({ lang }: { lang: Lang }) {
  const [presetIdx, setPresetIdx] = useState(0);
  const [statement, setStatement] = useState(LINTER_PRESETS[0].statement);
  const [hasParent, setHasParent] = useState(LINTER_PRESETS[0].meta.hasParent);
  const [hasMethod, setHasMethod] = useState(LINTER_PRESETS[0].meta.hasMethod);
  const [hasCriteria, setHasCriteria] = useState(LINTER_PRESETS[0].meta.hasCriteria);

  const result = useMemo(
    () => lintRequirementInteractive(statement, { hasParent, hasMethod, hasCriteria }),
    [statement, hasParent, hasMethod, hasCriteria],
  );

  const applyPreset = (idx: number) => {
    const p = LINTER_PRESETS[idx];
    setPresetIdx(idx);
    setStatement(p.statement);
    setHasParent(p.meta.hasParent);
    setHasMethod(p.meta.hasMethod);
    setHasCriteria(p.meta.hasCriteria);
  };

  const applyRewrite = () => {
    const srcIdx = presetIdx >= 0 ? presetIdx : 0;
    setStatement(LINTER_PRESETS[srcIdx].rewrite);
    setHasParent(true);
    setHasMethod(true);
    setHasCriteria(true);
    setPresetIdx(-1);
  };

  const scoreColor =
    result.score >= 90 ? 'text-emerald-400' : result.score >= 60 ? 'text-amber-400' : 'text-rose-400';

  return (
    <section id="gtwr-playground" className="border-y border-white/10 bg-[#0C0C12] py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <div className="font-mono text-xs font-semibold uppercase tracking-wider text-violet-400">
              {lang === 'es' ? 'Playground Interactivo INCOSE GtWR v4' : 'Interactive INCOSE GtWR v4 Playground'}
            </div>
            <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
              {lang === 'es'
                ? 'Linter de Requisitos en Tiempo Real'
                : 'Live Requirements Quality & Atomicity Linter'}
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-zinc-400">
              {lang === 'es'
                ? 'El mismo motor determinista de reglas del CLI v-blueprint lint: detecta ambigüedades, requisitos compuestos y falta de criterios de verificación antes de generar código.'
                : 'Powered by the exact deterministic rules used in v-blueprint lint: catches vague terms, compound obligations, and missing V&V criteria before coding begins.'}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#111118] px-4 py-2.5 text-right">
            <div className="font-mono text-[11px] text-zinc-400">GtWR Quality Score</div>
            <div className={`font-display text-3xl font-bold ${scoreColor}`}>{result.score}/100</div>
          </div>
        </div>

        {/* Presets */}
        <div className="mb-5 flex flex-wrap gap-2">
          {LINTER_PRESETS.map((preset, idx) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(idx)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                idx === presetIdx
                  ? 'border-violet-500/50 bg-violet-500/15 text-violet-200'
                  : 'border-white/10 bg-[#111118] text-zinc-400 hover:text-white'
              }`}
            >
              {preset.label[lang]}
            </button>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-white/12 bg-[#111118] p-5 lg:col-span-6">
            <label className="mb-2 block font-mono text-xs text-zinc-400">
              {lang === 'es' ? 'Enunciado del requisito (SYS-*)' : 'Requirement Statement (SYS-*)'}
            </label>
            <textarea
              rows={4}
              value={statement}
              onChange={(e) => setStatement(e.target.value)}
              className="w-full rounded-xl border border-white/12 bg-[#09090E] p-3.5 font-mono text-xs leading-relaxed text-zinc-100 focus:border-violet-500 focus:outline-none"
            />

            <div className="mt-4 flex flex-wrap gap-4 text-xs text-zinc-300">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasParent}
                  onChange={(e) => setHasParent(e.target.checked)}
                  className="accent-violet-500"
                />
                <span className="font-mono">parent_id (STK-*)</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasMethod}
                  onChange={(e) => setHasMethod(e.target.checked)}
                  className="accent-violet-500"
                />
                <span className="font-mono">verification_method</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasCriteria}
                  onChange={(e) => setHasCriteria(e.target.checked)}
                  className="accent-violet-500"
                />
                <span className="font-mono">success_criteria</span>
              </label>
            </div>

            <button
              type="button"
              onClick={applyRewrite}
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
            >
              <Wand2 className="h-3.5 w-3.5" />
              <span>
                {lang === 'es' ? 'Ver versión atomizada INCOSE (100/100)' : 'Apply Clean Atomic INCOSE Rewrite'}
              </span>
            </button>
          </div>

          <div className="rounded-2xl border border-white/12 bg-[#111118] p-5 lg:col-span-6">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-xs text-zinc-400">
                {lang === 'es' ? 'Diagnóstico Automático' : 'Automated Diagnostics'}
              </span>
              <span className="font-mono text-xs text-zinc-400">
                Errors: {result.errors} · Warnings: {result.warnings}
              </span>
            </div>

            {result.findings.length === 0 ? (
              <div className="flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                <div>
                  <div className="font-semibold">
                    {lang === 'es' ? 'Requisito Atómico y Verificable (100/100)' : 'Atomic & Verifiable Requirement (100/100)'}
                  </div>
                  <p className="mt-1 text-xs text-emerald-300/80">
                    {lang === 'es'
                      ? 'Listo para congelar en SRR y asignar a un elemento atómico ELM-*.'
                      : 'Ready for SRR baseline freeze and allocation to an atomic ELM-* element.'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {result.findings.map((f, idx) => (
                  <div
                    key={`${f.rule}-${idx}`}
                    className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs ${
                      f.severity === 'error'
                        ? 'border-rose-500/30 bg-rose-500/10 text-rose-200'
                        : 'border-amber-500/30 bg-amber-500/10 text-amber-200'
                    }`}
                  >
                    {f.severity === 'error' ? (
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                    ) : (
                      <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    )}
                    <div>
                      <span className="mr-2 rounded bg-black/30 px-1.5 py-0.5 font-mono text-[10px] font-bold">
                        {f.rule}
                      </span>
                      <span>{f.message[lang]}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
