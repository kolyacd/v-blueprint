import { Search, GitBranch, ArrowUpRight, Compass } from 'lucide-react';
import type { Lang } from '../lib/gtwrLinter';

interface NavbarProps {
  lang: Lang;
  onToggleLang: () => void;
  currentPath: string;
  onNavigate: (path: string) => void;
  onOpenSearch: () => void;
}

export function Navbar({ lang, onToggleLang, currentPath, onNavigate, onOpenSearch }: NavbarProps) {
  const isDocs = currentPath.startsWith('/docs');
  const isPlayground = currentPath === '/playground';

  const handleHashJump = (sectionId: string) => {
    if (currentPath !== '/') {
      onNavigate('/');
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#09090E]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex items-center gap-2.5 text-left group"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-violet-500/40 bg-violet-500/15 text-violet-300 shadow-inner">
              <Compass className="h-4 w-4 transition-transform group-hover:rotate-12" />
            </span>
            <span className="font-display text-base font-bold tracking-tight text-white">
              V-Blueprint
            </span>
          </button>
          <span className="hidden rounded-full border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[11px] text-zinc-400 sm:inline-block">
            v1.0 · MIT
          </span>
        </div>

        <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
          <button
            type="button"
            onClick={() => onNavigate('/docs/getting-started')}
            className={`transition ${isDocs ? 'text-violet-400' : 'text-zinc-400 hover:text-white'}`}
          >
            {lang === 'es' ? 'Documentación' : 'Docs'}
          </button>
          <button
            type="button"
            onClick={() => handleHashJump('vmodel-explorer')}
            className="text-zinc-400 transition hover:text-white"
          >
            {lang === 'es' ? 'Modelo en V' : 'V-Model'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/playground')}
            className={`transition ${isPlayground ? 'text-cyan-400' : 'text-zinc-400 hover:text-white'}`}
          >
            {lang === 'es' ? 'Linter GtWR' : 'GtWR Linter'}
          </button>
          <button
            type="button"
            onClick={() => handleHashJump('skills-grid')}
            className="text-zinc-400 transition hover:text-white"
          >
            Skills
          </button>
        </nav>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenSearch}
            className="hidden items-center gap-2 rounded-lg border border-white/10 bg-[#13131A] px-3 py-1.5 text-xs text-zinc-400 transition hover:border-white/20 hover:text-white sm:inline-flex"
            aria-label="Search documentation"
          >
            <Search className="h-3.5 w-3.5" />
            <span>{lang === 'es' ? 'Buscar...' : 'Search...'}</span>
            <kbd className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={onToggleLang}
            className="inline-flex items-center rounded-lg border border-white/10 bg-[#13131A] px-2.5 py-1.5 font-mono text-xs font-medium text-zinc-200 transition hover:border-violet-400/50 hover:text-white"
            title="Switch language ES / EN"
          >
            <span className={lang === 'es' ? 'text-violet-400 font-semibold' : 'text-zinc-500'}>ES</span>
            <span className="mx-1 text-zinc-600">/</span>
            <span className={lang === 'en' ? 'text-cyan-400 font-semibold' : 'text-zinc-500'}>EN</span>
          </button>

          <a
            href="https://github.com/kolyacd/v-blueprint"
            target="_blank"
            rel="noreferrer"
            className="hidden items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-zinc-300 transition hover:bg-white/10 hover:text-white lg:inline-flex"
          >
            <GitBranch className="h-3.5 w-3.5" />
            <span>GitHub</span>
          </a>

          <button
            type="button"
            onClick={() => onNavigate('/docs/getting-started')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm shadow-violet-600/30 transition hover:bg-violet-500"
          >
            <span>{lang === 'es' ? 'Empezar' : 'Get Started'}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
}
