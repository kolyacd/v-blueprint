import { useState } from 'react';
import { ArrowRight, Check, Copy, ShieldCheck, Sparkles } from 'lucide-react';
import type { Lang } from '../lib/gtwrLinter';

interface HeroProps {
  lang: Lang;
  onNavigate: (path: string) => void;
}

const INSTALL_CMDS = [
  { id: 'npx', label: 'npx (GitHub)', cmd: 'npx github:kolyacd/v-blueprint init' },
  { id: 'adopt', label: 'Reverse-V Legacy', cmd: 'npx github:kolyacd/v-blueprint adopt --dir . --write' },
  { id: 'global', label: 'npm global', cmd: 'npm i -g github:kolyacd/v-blueprint' },
];

export function Hero({ lang, onNavigate }: HeroProps) {
  const [tab, setTab] = useState('npx');
  const [copied, setCopied] = useState(false);

  const activeCmd = INSTALL_CMDS.find((c) => c.id === tab)?.cmd || INSTALL_CMDS[0].cmd;

  const copyCommand = () => {
    navigator.clipboard.writeText(activeCmd);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section className="relative overflow-hidden border-b border-white/10 blueprint-grid">
      <div className="hero-glow pointer-events-none absolute inset-0" />
      <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3.5 py-1 text-xs font-medium text-violet-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                {lang === 'es'
                  ? 'Open Source · INCOSE SEH v5 · ISO 15288 · Modelo en V'
                  : 'Open Source · INCOSE SEH v5 · ISO 15288 · V-Model'}
              </span>
            </div>

            <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl lg:leading-[1.08]">
              {lang === 'es' ? (
                <>
                  De la idea al software{' '}
                  <span className="bg-gradient-to-r from-violet-400 via-cyan-300 to-emerald-400 bg-clip-text text-transparent">
                    verificado con rigor aeroespacial
                  </span>
                </>
              ) : (
                <>
                  From raw idea to{' '}
                  <span className="bg-gradient-to-r from-violet-400 via-cyan-300 to-emerald-400 bg-clip-text text-transparent">
                    aerospace-verified AI software
                  </span>
                </>
              )}
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-relaxed text-zinc-300 sm:text-lg">
              {lang === 'es'
                ? 'Framework open-source de specs y skills para asistentes de IA inspirado en AI Blueprint y fundamentado en Ingeniería de Sistemas INCOSE. Atomiza cualquier aplicación hasta sus componentes mínimos, blinda las interfaces y demuestra objetivamente que el código cumple cada requisito.'
                : 'An open-source, file-backed skills & verification framework inspired by AI Blueprint and grounded in INCOSE Systems Engineering. Decompose any app idea into atomic testable units, lock N² interfaces, and prove objectively that your software satisfies every requirement.'}
            </p>

            {/* Install command switcher */}
            <div className="mt-8 max-w-xl overflow-hidden rounded-xl border border-white/12 bg-[#111118] shadow-xl">
              <div className="flex items-center justify-between border-b border-white/8 bg-[#181822] px-3 py-1.5">
                <div className="flex gap-1">
                  {INSTALL_CMDS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(item.id)}
                      className={`rounded-md px-2.5 py-1 font-mono text-[11px] transition ${
                        tab === item.id
                          ? 'bg-violet-500/20 text-violet-300 border border-violet-500/30'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={copyCommand}
                  className="inline-flex items-center gap-1 rounded px-2 py-1 font-mono text-[11px] text-zinc-400 transition hover:bg-white/10 hover:text-white"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? 'OK' : 'Copy'}</span>
                </button>
              </div>
              <div className="flex items-center gap-2.5 px-4 py-3 font-mono text-xs sm:text-sm text-cyan-300">
                <span className="select-none text-zinc-500">$</span>
                <code className="truncate">{activeCmd}</code>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => onNavigate('/docs/getting-started')}
                className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 transition hover:bg-violet-500"
              >
                <span>{lang === 'es' ? 'Leer Documentación' : 'Read the Docs'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => document.getElementById('vmodel-explorer')?.scrollIntoView({ behavior: 'smooth' })}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#13131A] px-5 py-3 text-sm font-semibold text-zinc-200 transition hover:border-cyan-400/50 hover:text-white"
              >
                <span>{lang === 'es' ? 'Explorar Modelo en V' : 'Explore the V-Model'}</span>
              </button>
            </div>
          </div>

          {/* Right Live CLI Telemetry Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-white/12 bg-[#111118]/95 p-5 shadow-2xl">
              <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                  <span className="ml-2 font-mono text-xs text-zinc-400">pulseops · v-blueprint trace</span>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] text-emerald-300">
                  <ShieldCheck className="h-3 w-3" />
                  5/5 Gates OK
                </span>
              </div>

              <pre className="overflow-x-auto font-mono text-[11.5px] leading-relaxed text-zinc-300">
                <code>{`$ v-blueprint status --dir examples/smart-dispatch-app

V-Blueprint Telemetry — PulseOps (tailoring: standard)
------------------------------------------------------
Left-V:   STK=3  SYS=6  ARC=4  IFC=4  ELM=6
Right-V:  VCS=6  VAL=3  GtWR Score=100/100
Coverage: Alloc=100%  Verify=100%  Validate=100%
Gates:    SRR:OK  PDR:OK  CDR:OK  SVR:OK  ORR:OK

$ v-blueprint trace --dir examples/smart-dispatch-app
SYS-001 <- [STK-001] -> ELM-001 -> Test       [VCS-001 ✓]
SYS-003 <- [STK-001] -> ELM-003 -> Analysis   [VCS-003 ✓]
SYS-004 <- [STK-002] -> ELM-004 -> Demo       [VCS-004 ✓]
SYS-005 <- [STK-003] -> ELM-005 -> Inspection [VCS-005 ✓]`}</code>
              </pre>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
