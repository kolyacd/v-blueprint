import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Search, Terminal, Layers, X } from 'lucide-react';
import { DOC_PAGES } from '../data/docsData';
import { SKILLS_DATA } from '../data/skillsData';
import { VMODEL_NODES } from '../data/vmodelData';
import type { Lang } from '../lib/gtwrLinter';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  lang: Lang;
  onNavigate: (path: string) => void;
}

export function CommandPalette({ open, onClose, lang, onNavigate }: CommandPaletteProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const all = [
      ...DOC_PAGES.map((p) => ({
        kind: 'doc' as const,
        title: p.title[lang],
        sub: `${p.category[lang]} · /docs/${p.slug}`,
        action: () => onNavigate(`/docs/${p.slug}`),
      })),
      ...SKILLS_DATA.map((s) => ({
        kind: 'skill' as const,
        title: `${s.command} — ${s.title[lang]}`,
        sub: `${s.badge} · ${s.output}`,
        action: () => {
          onNavigate('/');
          setTimeout(() => document.getElementById('skills-grid')?.scrollIntoView({ behavior: 'smooth' }), 60);
        },
      })),
      ...VMODEL_NODES.map((n) => ({
        kind: 'stage' as const,
        title: `${n.step} ${n.title[lang]} (${n.gate})`,
        sub: n.isoProcess[lang],
        action: () => {
          onNavigate('/');
          setTimeout(() => document.getElementById('vmodel-explorer')?.scrollIntoView({ behavior: 'smooth' }), 60);
        },
      })),
    ];

    if (!q) return all.slice(0, 10);
    return all.filter((item) => item.title.toLowerCase().includes(q) || item.sub.toLowerCase().includes(q)).slice(0, 12);
  }, [query, lang, onNavigate]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-4 pt-20 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-white/15 bg-[#13131A] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center border-b border-white/10 px-4 py-3">
          <Search className="mr-3 h-4 w-4 text-zinc-400" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              lang === 'es'
                ? 'Buscar docs, etapas del Modelo en V o skills /v-*...'
                : 'Search docs, V-Model stages, or /v-* skills...'
            }
            className="w-full bg-transparent text-sm text-white placeholder-zinc-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2">
          {items.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-zinc-500">
              {lang === 'es' ? 'Sin resultados para esa búsqueda.' : 'No matching items found.'}
            </p>
          ) : (
            items.map((item, idx) => (
              <button
                key={`${item.kind}-${idx}`}
                type="button"
                onClick={() => {
                  item.action();
                  onClose();
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-white/8"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#1A1A23] text-violet-400">
                  {item.kind === 'doc' ? (
                    <BookOpen className="h-4 w-4" />
                  ) : item.kind === 'skill' ? (
                    <Terminal className="h-4 w-4 text-cyan-400" />
                  ) : (
                    <Layers className="h-4 w-4 text-emerald-400" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-zinc-100">{item.title}</div>
                  <div className="truncate font-mono text-xs text-zinc-400">{item.sub}</div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
