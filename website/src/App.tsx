import { useEffect, useState } from 'react';
import type { Lang } from './lib/gtwrLinter';
import { Navbar } from './components/Navbar';
import { CommandPalette } from './components/CommandPalette';
import { Hero } from './components/Hero';
import { ProblemComparison } from './components/ProblemComparison';
import { InteractiveVModel } from './components/InteractiveVModel';
import { DigitalThreadDemo } from './components/DigitalThreadDemo';
import { LiveGtwrLinter } from './components/LiveGtwrLinter';
import { SkillsGrid } from './components/SkillsGrid';
import { ToolAdaptersStrip } from './components/ToolAdaptersStrip';
import { ReverseAdoptionSection } from './components/ReverseAdoptionSection';
import { DocsLayout } from './components/DocsLayout';
import { Footer } from './components/Footer';

export function App() {
  const [lang, setLang] = useState<Lang>('es');
  const [path, setPath] = useState<string>(() => window.location.pathname || '/');
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onPopState = () => setPath(window.location.pathname || '/');
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const navigate = (nextPath: string) => {
    if (nextPath !== window.location.pathname) {
      window.history.pushState({}, '', nextPath);
      setPath(nextPath);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const renderMain = () => {
    if (path.startsWith('/docs')) {
      const slug = path.replace(/^\/docs\/?/, '') || 'getting-started';
      return <DocsLayout slug={slug} lang={lang} onNavigate={navigate} />;
    }

    if (path === '/playground') {
      return (
        <div className="py-8">
          <LiveGtwrLinter lang={lang} />
          <DigitalThreadDemo lang={lang} />
        </div>
      );
    }

    return (
      <>
        <Hero lang={lang} onNavigate={navigate} />
        <ProblemComparison lang={lang} />
        <InteractiveVModel lang={lang} />
        <DigitalThreadDemo lang={lang} />
        <LiveGtwrLinter lang={lang} />
        <ReverseAdoptionSection lang={lang} onNavigate={navigate} />
        <SkillsGrid lang={lang} />
        <ToolAdaptersStrip lang={lang} />
      </>
    );
  };

  return (
    <div className="min-h-screen bg-[#09090E] text-[#F4F4F5]">
      <Navbar
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === 'es' ? 'en' : 'es'))}
        currentPath={path}
        onNavigate={navigate}
        onOpenSearch={() => setSearchOpen(true)}
      />
      <CommandPalette
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        lang={lang}
        onNavigate={navigate}
      />
      {renderMain()}
      <Footer lang={lang} onNavigate={navigate} />
    </div>
  );
}

export default App;
