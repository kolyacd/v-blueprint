import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Info, Lightbulb, ChevronDown } from 'lucide-react';
import { DOC_PAGES, type DocPage } from '../data/docsData';
import type { Lang } from '../lib/gtwrLinter';
import { CodeBlock } from './CodeBlock';

interface DocsLayoutProps {
  slug: string;
  lang: Lang;
  onNavigate: (path: string) => void;
}

function renderInlineCode(text: string) {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, idx) =>
    part.startsWith('`') && part.endsWith('`') ? (
      <code
        key={idx}
        className="rounded border border-white/10 bg-[#181822] px-1.5 py-0.5 font-mono text-[12px] text-cyan-300"
      >
        {part.slice(1, -1)}
      </code>
    ) : (
      part
    ),
  );
}

export function DocsLayout({ slug, lang, onNavigate }: DocsLayoutProps) {
  const pageIndex = Math.max(0, DOC_PAGES.findIndex((p) => p.slug === slug));
  const page: DocPage = DOC_PAGES[pageIndex] || DOC_PAGES[0];
  const prevPage = pageIndex > 0 ? DOC_PAGES[pageIndex - 1] : null;
  const nextPage = pageIndex < DOC_PAGES.length - 1 ? DOC_PAGES[pageIndex + 1] : null;

  const [activeHeading, setActiveHeading] = useState(page.blocks[0]?.id || '');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setActiveHeading(page.blocks[0]?.id || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [page.slug]);

  useEffect(() => {
    const onScroll = () => {
      for (const block of page.blocks) {
        const el = document.getElementById(block.id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top >= 60 && rect.top <= 240) {
            setActiveHeading(block.id);
            break;
          }
        }
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [page]);

  const groupedPages = useMemo(() => {
    const groups: { category: string; items: DocPage[] }[] = [];
    for (const doc of DOC_PAGES) {
      const cat = doc.category[lang];
      const existing = groups.find((g) => g.category === cat);
      if (existing) existing.items.push(doc);
      else groups.push({ category: cat, items: [doc] });
    }
    return groups;
  }, [lang]);

  const toggleGroup = (cat: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left Collapsible Sidebar */}
        <aside className="lg:col-span-3">
          <div className="sticky top-24 space-y-4 rounded-2xl border border-white/10 bg-[#111118] p-4">
            {groupedPages.map((group) => {
              const isCollapsed = Boolean(collapsedGroups[group.category]);
              return (
                <div key={group.category}>
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.category)}
                    className="flex w-full items-center justify-between py-1 text-left font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-400 hover:text-zinc-200"
                  >
                    <span>{group.category}</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform ${isCollapsed ? '-rotate-90' : ''}`}
                    />
                  </button>
                  {!isCollapsed && (
                    <ul className="mt-1.5 space-y-1 border-l border-white/10 pl-2.5">
                      {group.items.map((item) => {
                        const isActive = item.slug === page.slug;
                        return (
                          <li key={item.slug}>
                            <button
                              type="button"
                              onClick={() => onNavigate(`/docs/${item.slug}`)}
                              className={`block w-full rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                                isActive
                                  ? 'border-l-2 border-violet-500 bg-violet-500/15 font-semibold text-violet-200'
                                  : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-100'
                              }`}
                            >
                              {item.title[lang]}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </aside>

        {/* Center Content */}
        <main className="min-w-0 lg:col-span-6 xl:col-span-7">
          <div className="max-w-3xl">
            <div className="font-mono text-xs font-semibold uppercase tracking-wider text-violet-400">
              {page.category[lang]}
            </div>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {page.title[lang]}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-zinc-300">{page.subtitle[lang]}</p>

            <div className="mt-8 space-y-10 border-t border-white/10 pt-8">
              {page.blocks.map((block) => (
                <section key={block.id} id={block.id} className="scroll-mt-24 space-y-4">
                  <h2 className="font-display text-2xl font-bold text-white">{block.heading[lang]}</h2>

                  {block.paragraphs[lang].map((p, idx) => (
                    <p key={idx} className="text-sm leading-7 text-zinc-300 sm:text-[15px]">
                      {renderInlineCode(p)}
                    </p>
                  ))}

                  {block.callout && (
                    <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-4">
                      <div className="flex items-center gap-2 text-xs font-semibold text-violet-200">
                        {block.callout.tone === 'tip' ? (
                          <Lightbulb className="h-4 w-4 text-amber-300" />
                        ) : (
                          <Info className="h-4 w-4 text-cyan-300" />
                        )}
                        <span>{block.callout.title[lang]}</span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-zinc-200">
                        {block.callout.body[lang]}
                      </p>
                    </div>
                  )}

                  {block.code && <CodeBlock filename={block.code.filename} content={block.code.content} />}

                  {block.table && (
                    <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#111118]">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-white/10 bg-[#181822] font-mono text-zinc-300">
                          <tr>
                            {block.table.headers[lang].map((h) => (
                              <th key={h} className="px-4 py-2.5 font-semibold">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/8 text-zinc-300">
                          {block.table.rows[lang].map((row, rIdx) => (
                            <tr key={rIdx} className="hover:bg-white/[0.02]">
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={`px-4 py-2.5 ${cIdx === 0 ? 'font-mono font-medium text-cyan-300' : ''}`}
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              ))}
            </div>

            {/* Prev / Next Paginator */}
            <div className="mt-12 grid gap-4 border-t border-white/10 pt-6 sm:grid-cols-2">
              {prevPage ? (
                <button
                  type="button"
                  onClick={() => onNavigate(`/docs/${prevPage.slug}`)}
                  className="flex flex-col items-start rounded-xl border border-white/10 bg-[#111118] p-4 text-left transition hover:border-violet-500/40"
                >
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-400">
                    <ChevronLeft className="h-3.5 w-3.5" />
                    {lang === 'es' ? 'Anterior' : 'Previous'}
                  </span>
                  <span className="mt-1 text-sm font-semibold text-white">{prevPage.title[lang]}</span>
                </button>
              ) : (
                <div />
              )}

              {nextPage && (
                <button
                  type="button"
                  onClick={() => onNavigate(`/docs/${nextPage.slug}`)}
                  className="flex flex-col items-end rounded-xl border border-white/10 bg-[#111118] p-4 text-right transition hover:border-violet-500/40"
                >
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-400">
                    {lang === 'es' ? 'Siguiente' : 'Next'}
                    <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                  <span className="mt-1 text-sm font-semibold text-white">{nextPage.title[lang]}</span>
                </button>
              )}
            </div>
          </div>
        </main>

        {/* Right Sticky Table of Contents */}
        <aside className="hidden xl:col-span-2 xl:block">
          <div className="sticky top-24">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              {lang === 'es' ? 'En esta página' : 'On This Page'}
            </div>
            <ul className="mt-3 space-y-2 border-l border-white/10 pl-3 text-xs">
              {page.blocks.map((block) => (
                <li key={block.id}>
                  <a
                    href={`#${block.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      setActiveHeading(block.id);
                      document.getElementById(block.id)?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className={`block transition ${
                      activeHeading === block.id
                        ? 'font-medium text-violet-400'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {block.heading[lang]}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
