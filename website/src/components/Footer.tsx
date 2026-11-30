import { Compass } from 'lucide-react';
import type { Lang } from '../lib/gtwrLinter';

export function Footer({ lang, onNavigate }: { lang: Lang; onNavigate: (path: string) => void }) {
  return (
    <footer className="border-t border-white/10 bg-[#07070B] py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-violet-400" />
              <span className="font-display font-bold text-white">V-Blueprint</span>
              <span className="rounded border border-white/10 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                MIT
              </span>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-zinc-400">
              {lang === 'es'
                ? 'Proyecto open-source 100% original que traslada la Ingeniería de Sistemas (INCOSE SEH v5, ISO/IEC/IEEE 15288, GtWR v4, NASA V&V) al desarrollo de software asistido por IA.'
                : '100% originally authored open-source project translating Systems Engineering (INCOSE SEH 5th Ed., ISO/IEC/IEEE 15288, GtWR v4, NASA V&V) into AI software engineering.'}
            </p>
            <div className="mt-3 flex flex-wrap gap-3 font-mono text-[11px] text-cyan-400">
              <a href="https://v-blueprint.dev" className="hover:underline">
                v-blueprint.dev
              </a>
              <span className="text-zinc-600">·</span>
              <a
                href="https://github.com/kolyacd/v-blueprint"
                target="_blank"
                rel="noreferrer"
                className="hover:underline"
              >
                github.com/kolyacd/v-blueprint
              </a>
            </div>
          </div>

          <div className="text-xs text-zinc-400">
            <div className="mb-2.5 font-semibold text-zinc-200">
              {lang === 'es' ? 'Documentación' : 'Documentation'}
            </div>
            <ul className="space-y-1.5">
              <li>
                <button type="button" onClick={() => onNavigate('/docs/getting-started')} className="hover:text-white">
                  Getting Started
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/docs/v-model')} className="hover:text-white">
                  Iterative V-Model & Gates
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/docs/requirements-gtwr')} className="hover:text-white">
                  Requirements & GtWR v4
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/docs/worked-example')} className="hover:text-white">
                  PulseOps Worked Example
                </button>
              </li>
            </ul>
          </div>

          <div className="text-xs text-zinc-400">
            <div className="mb-2.5 font-semibold text-zinc-200">
              {lang === 'es' ? 'Inspiración Conceptual y Licencia' : 'Conceptual Attribution & License'}
            </div>
            <p className="leading-relaxed">
              {lang === 'es'
                ? 'Inspirado en la arquitectura de skills de ai-blueprint.dev y en los principios conceptuales de INCOSE SE Handbook 5ª Ed., ISO/IEC/IEEE 15288:2023 y NASA/SP-2011-6128. Distribuido bajo licencia MIT.'
                : 'Inspired by ai-blueprint.dev workflow ergonomics and conceptually grounded in INCOSE SE Handbook 5th Ed., ISO/IEC/IEEE 15288:2023, and NASA/SP-2011-6128. Licensed under MIT.'}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
