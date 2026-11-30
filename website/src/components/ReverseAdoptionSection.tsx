import { useState } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, FileSearch, GitPullRequest } from 'lucide-react';
import type { Lang } from '../lib/gtwrLinter';

interface LegacyCase {
  id: string;
  label: { es: string; en: string };
  command: string;
  score: number;
  intent: { es: string; en: string };
  whatItDoes: { es: string[]; en: string[] };
  gaps: { type: 'MISSING' | 'UNTESTED' | 'MONOLITH'; text: { es: string; en: string } }[];
  remediation: { es: string; en: string };
}

const LEGACY_CASES: LegacyCase[] = [
  {
    id: 'express-api',
    label: { es: 'API Express Legacy (2021)', en: 'Legacy Express API (2021)' },
    command: 'v-blueprint adopt --dir . --intent "Auth, recurring Stripe billing, CSV SLA audit" --write',
    score: 54,
    intent: {
      es: 'Autenticar usuarios, cobrar suscripciones Stripe y exportar auditoría CSV de SLAs.',
      en: 'Authenticate users, charge recurring Stripe subscriptions, and export SLA CSV audits.',
    },
    whatItDoes: {
      es: [
        'ARC-001 src/auth (4 archivos · 2 tests) -> POST /login operativo',
        'ARC-002 src/billing (3 archivos · 0 tests) -> webhooks básicos',
        'IFC-001..003 detectados entre Express, PostgreSQL y cliente HTTP',
      ],
      en: [
        'ARC-001 src/auth (4 files · 2 tests) -> POST /login working',
        'ARC-002 src/billing (3 files · 0 tests) -> basic webhook handler',
        'IFC-001..003 discovered across Express, PostgreSQL, and outbound HTTP',
      ],
    },
    gaps: [
      {
        type: 'MISSING',
        text: {
          es: 'Falta del propósito original: exportación CSV de auditoría SLA (0 evidencias en código).',
          en: 'Missing from original intent: SLA CSV audit export (0 code or test matches).',
        },
      },
      {
        type: 'UNTESTED',
        text: {
          es: 'Punto ciego de verificación: ARC-002 src/billing (640 LOC, 0 tests automatizados).',
          en: 'Verification blind spot: ARC-002 src/billing (640 LOC, 0 automated tests).',
        },
      },
      {
        type: 'MONOLITH',
        text: {
          es: 'Archivo no atómico: src/billing/invoiceEngine.js (418 LOC > 300).',
          en: 'Non-atomic monolith: src/billing/invoiceEngine.js (418 LOC > 300).',
        },
      },
    ],
    remediation: {
      es: 'Ejecuta /v-gap para generar SYS-007 (exportación CSV), partir invoiceEngine en 3 ELM-* y añadir VCS-* en billing.',
      en: 'Run /v-gap to derive SYS-007 (CSV export), split invoiceEngine into 3 ELM-* units, and add VCS-* checks for billing.',
    },
  },
  {
    id: 'saas-crm',
    label: { es: 'Dashboard SaaS Heredado', en: 'Inherited SaaS Dashboard' },
    command: 'v-blueprint adopt --dir . --intent "Multi-tenant RBAC, alert webhooks, offline export" --write',
    score: 68,
    intent: {
      es: 'Control RBAC multi-tenant, webhooks de alerta y exportación offline.',
      en: 'Multi-tenant RBAC, alert webhooks, and offline data export.',
    },
    whatItDoes: {
      es: [
        'ARC-001 src/routes (7 archivos · 5 tests) -> endpoints REST tenant-scoped',
        'ARC-002 src/webhooks (2 archivos · 1 test) -> envío HTTP síncrono',
        'ARC-003 src/ui (14 archivos · 0 tests) -> vistas React del panel',
      ],
      en: [
        'ARC-001 src/routes (7 files · 5 tests) -> tenant-scoped REST endpoints',
        'ARC-002 src/webhooks (2 files · 1 test) -> synchronous HTTP dispatch',
        'ARC-003 src/ui (14 files · 0 tests) -> React dashboard views',
      ],
    },
    gaps: [
      {
        type: 'MISSING',
        text: {
          es: 'Falta modo degradado/offline y cola de reintentos garantizada para webhooks.',
          en: 'Missing offline export mode and guaranteed webhook outbox retry behavior.',
        },
      },
      {
        type: 'UNTESTED',
        text: {
          es: 'Sin tests en capa UI ni validación E2E contra STK-* de usuario multi-tenant.',
          en: 'Zero automated tests in UI layer and no end-to-end RBAC validation (VAL-*).',
        },
      },
    ],
    remediation: {
      es: 'Ejecuta /v-gap para blindar IFC-002 con outbox persistente y añadir pruebas VAL-* de aislamiento entre tenants.',
      en: 'Run /v-gap to harden IFC-002 with a persistent outbox and add multi-tenant isolation VAL-* drills.',
    },
  },
];

export function ReverseAdoptionSection({
  lang,
  onNavigate,
}: {
  lang: Lang;
  onNavigate: (path: string) => void;
}) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const current = LEGACY_CASES[selectedIdx];

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <div className="font-mono text-xs font-semibold uppercase tracking-wider text-amber-400">
            {lang === 'es' ? 'Reverse-V · Repositorios y Apps Antiguas' : 'Reverse-V · Legacy Codebases'}
          </div>
          <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
            {lang === 'es'
              ? 'El camino inverso: analiza código viejo y mide qué falta frente a su propósito original'
              : 'Walk the V backwards: audit legacy repos and surface what is missing vs. original intent'}
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-zinc-400">
            {lang === 'es'
              ? 'Escanea código real, reconstruye subsistemas ARC-* e interfaces IFC-*, detecta puntos ciegos sin tests y compara la realidad as-built contra la idea inicial con v-blueprint adopt.'
              : 'Scan existing codebases bottom-up, reconstruct ARC-* subsystems and IFC-* interfaces, uncover untested blind spots, and diff reality against original intent with v-blueprint adopt.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('/docs/legacy-adoption')}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20"
        >
          <span>{lang === 'es' ? 'Ver guía Reverse-V' : 'Read Reverse-V Guide'}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Presets */}
      <div className="mb-5 flex flex-wrap gap-2">
        {LEGACY_CASES.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSelectedIdx(idx)}
            className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition ${
              idx === selectedIdx
                ? 'border-amber-400/60 bg-amber-500/15 text-amber-200'
                : 'border-white/10 bg-[#111118] text-zinc-400 hover:text-white'
            }`}
          >
            {item.label[lang]}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-white/12 bg-[#111118] p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-4 md:flex-row md:items-center">
          <div className="flex items-center gap-2.5 overflow-x-auto font-mono text-xs text-cyan-300">
            <FileSearch className="h-4 w-4 shrink-0 text-amber-400" />
            <code>{current.command}</code>
          </div>
          <div className="shrink-0 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1 font-mono text-xs font-semibold text-amber-300">
            Alignment Score: {current.score}/100
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            <div className="rounded-xl border border-white/10 bg-[#0A0A0F] p-4">
              <div className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                {lang === 'es' ? 'Propósito Original Declarado' : 'Declared Original Purpose'}
              </div>
              <p className="mt-1.5 text-sm text-zinc-200">{current.intent[lang]}</p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#0A0A0F] p-4">
              <div className="mb-2.5 flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{lang === 'es' ? 'Lo que hoy hace el código (As-Built)' : 'What Code Actually Does Today (As-Built)'}</span>
              </div>
              <ul className="space-y-2 font-mono text-xs text-zinc-300">
                {current.whatItDoes[lang].map((line, i) => (
                  <li key={i}>• {line}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-col justify-between space-y-4">
            <div className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-4">
              <div className="mb-2.5 flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-rose-300">
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>
                  {lang === 'es'
                    ? 'Qué falta para alcanzar el propósito + puntos ciegos'
                    : 'Missing vs. Original Intent & Blind Spots'}
                </span>
              </div>
              <div className="space-y-2.5">
                {current.gaps.map((g, i) => (
                  <div key={i} className="text-xs leading-relaxed text-zinc-200">
                    <span className="mr-2 rounded bg-black/40 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                      {g.type}
                    </span>
                    <span>{g.text[lang]}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-cyan-500/25 bg-cyan-500/5 p-4 text-xs text-cyan-200">
              <GitPullRequest className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
              <div>
                <div className="font-semibold text-white">
                  {lang === 'es' ? 'Ruta de remediación (/v-gap)' : 'Remediation Path (/v-gap)'}
                </div>
                <p className="mt-1 text-zinc-300">{current.remediation[lang]}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
