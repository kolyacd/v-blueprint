export interface VModelNode {
  id: string;
  step: string;
  side: 'left' | 'bottom' | 'right';
  level: number; // 0..4 top-to-bottom depth
  command: string;
  isoProcess: { es: string; en: string };
  title: { es: string; en: string };
  baseline: string;
  gate: string;
  question: { es: string; en: string };
  artifacts: string[];
  summary: { es: string; en: string };
  pairedWith?: string;
  snippet: string;
}

export const VMODEL_NODES: VModelNode[] = [
  {
    id: 'concept',
    step: '01',
    side: 'left',
    level: 0,
    command: '/v-concept',
    isoProcess: { es: 'Análisis de Misión / Negocio (BMA)', en: 'Business / Mission Analysis (BMA)' },
    title: { es: 'Idea y ConOps', en: 'Concept & ConOps' },
    baseline: 'CBL · 30%',
    gate: 'PIR / SDR',
    question: {
      es: '¿Qué problema real resolvemos y dónde está la frontera del sistema?',
      en: 'What measurable problem do we solve and where is the system boundary?',
    },
    artifacts: ['.vblueprint/01-concept/conops.md'],
    summary: {
      es: 'Acota el System of Interest (SoI), distingue dependencias externas, define modos de operación (Normal, Degraded, Recovery) y métricas MOE antes de tocar código.',
      en: 'Bounds the System of Interest (SoI), separates external dependencies, defines operational modes (Normal, Degraded, Recovery), and establishes stakeholder MOEs before coding.',
    },
    pairedWith: 'operate',
    snippet: `## System Boundary (ConOps)\nInside SoI: IntakeAPI (ARC-001) -> RoutingEngine (ARC-002)\nExternal: OIDC Identity, Slack Webhook\nMOE-1: P1 alert delivery <= 3000 ms median`,
  },
  {
    id: 'needs',
    step: '02',
    side: 'left',
    level: 1,
    command: '/v-needs',
    isoProcess: { es: 'Definición de Necesidades (SNRD)', en: 'Stakeholder Needs & Req Def (SNRD)' },
    title: { es: 'Necesidades STK-*', en: 'Stakeholder Needs' },
    baseline: 'CBL -> SBL',
    gate: 'SRR input',
    question: {
      es: '¿Cómo sabremos al final que construimos el sistema correcto?',
      en: 'How will we prove at the end that we built the right system?',
    },
    artifacts: ['.vblueprint/02-needs/stakeholders.md', '.vblueprint/02-needs/STK-*.md'],
    summary: {
      es: 'Captura necesidades libres de solución tecnológica y planifica desde el día 1 los escenarios de Validación (VAL-*) en el lado derecho de la V.',
      en: 'Captures solution-free stakeholder expectations and plans right-V Validation scenarios (VAL-*) upfront from Day 1.',
    },
    pairedWith: 'validate',
    snippet: `id: STK-001\nvalidation_method: "Demonstration"\nstatement: "The operations engineer needs PulseOps to route each unique critical incident within 3000 ms."`,
  },
  {
    id: 'requirements',
    step: '03',
    side: 'left',
    level: 2,
    command: '/v-requirements',
    isoProcess: { es: 'Requisitos del Sistema (SRD)', en: 'System Requirements Def (SRD)' },
    title: { es: 'Requisitos SYS-*', en: 'System Requirements' },
    baseline: 'SBL · 60%',
    gate: 'SRR',
    question: {
      es: '¿Cada requisito es único, medible, verificable y trazable al origen?',
      en: 'Is each obligation atomic, measurable, verifiable, and traced upward?',
    },
    artifacts: ['.vblueprint/03-requirements/SYS-*.md', '.vblueprint/03-requirements/glossary.md'],
    summary: {
      es: 'Transforma necesidades STK-* en obligaciones atómicas "shall" evaluadas automáticamente por el linter INCOSE GtWR v4, fijando método (Test/Analysis/Demo/Inspection) y criterio de éxito.',
      en: 'Transforms STK-* needs into atomic "shall" obligations checked by the deterministic INCOSE GtWR v4 linter, locking verification method and success criteria.',
    },
    pairedWith: 'verify',
    snippet: `id: SYS-001\nparent_id: STK-001\nverification_method: "Test"\nsuccess_criteria: "200 requests return HTTP 202 at p95 <= 150 ms"\nstatement: "When a valid IncidentPayload arrives, the IntakeAPI shall return HTTP 202 within 150 ms."`,
  },
  {
    id: 'architect',
    step: '04',
    side: 'left',
    level: 3,
    command: '/v-architect',
    isoProcess: { es: 'Arquitectura y Matriz N² (SAD)', en: 'System Architecture Def (SAD)' },
    title: { es: 'Arquitectura & IFC', en: 'Architecture & N²' },
    baseline: 'ABL entry',
    gate: 'PDR',
    question: {
      es: '¿Qué subsistemas existen (7 ± 2) y qué contratos exactos cruzan sus fronteras?',
      en: 'Which subsystems exist (7 ± 2 rule) and what contracts cross their boundaries?',
    },
    artifacts: ['.vblueprint/04-architecture/pbs-architecture.md', '.vblueprint/04-architecture/interfaces-n2.md'],
    summary: {
      es: 'Construye el Product Breakdown Structure (ARC-*), asigna cada requisito SYS-* a un subsistema y congela contratos entre pares en la matriz N² (IFC-*).',
      en: 'Defines the Product Breakdown Structure (ARC-*), allocates every SYS-* requirement to subsystems, and freezes peer boundary contracts in an N² Matrix (IFC-*).',
    },
    pairedWith: 'integrate',
    snippet: `| IFC-002 | ARC-001 -> ARC-002 | IncidentAccepted { incidentId, severity } | <= 50 ms |`,
  },
  {
    id: 'atomize',
    step: '05',
    side: 'left',
    level: 4,
    command: '/v-atomize',
    isoProcess: { es: 'Definición de Diseño (DD)', en: 'Design Definition (DD)' },
    title: { es: 'Atomización ELM-*', en: 'Atomic Design' },
    baseline: 'ABL · 90%',
    gate: 'CDR / RFC',
    question: {
      es: '¿Se entiende cada componente como caja negra lo bastante pequeña para implementarlo sin adivinar?',
      en: 'Is every leaf element small enough as a black box for AI to implement without guessing?',
    },
    artifacts: ['.vblueprint/05-atomic/ELM-*.md', '.vblueprint/06-verification/VCS-*.md'],
    summary: {
      es: 'Descompone subsistemas hasta elementos atómicos ELM-* de responsabilidad única y deja pre-creadas las hojas VCS-* antes de escribir código.',
      en: 'Decomposes subsystems into single-responsibility atomic ELM-* specs and pre-stages VCS-* compliance sheets before coding starts.',
    },
    pairedWith: 'implement',
    snippet: `id: ELM-003\narchitecture_id: ARC-002\ninterfaces: [IFC-002, IFC-003]\nsatisfies: [SYS-003]\ncontract: Pure shift matcher returning 1 responder + UTC SLA <= 200 ms`,
  },
  {
    id: 'implement',
    step: '06',
    side: 'bottom',
    level: 5,
    command: '/v-implement',
    isoProcess: { es: 'Implementación (IMP)', en: 'Implementation Process' },
    title: { es: 'Código + Tests Unitarios', en: 'Build & Unit Checks' },
    baseline: 'Realization',
    gate: 'Unit Check',
    question: {
      es: '¿Cumple cada unidad atómica su contrato de caja negra en aislamiento?',
      en: 'Does each atomic module pass its black-box contract in isolation?',
    },
    artifacts: ['src/**/*', 'tests/**/*.test.*'],
    summary: {
      es: 'El agente implementa un ELM-* cada vez con código limpio, etiquetas trazables (ELM-*/SYS-*) y tests unitarios deterministas antes de avanzar.',
      en: 'The coding agent realizes one ELM-* at a time with traceable ID tags and deterministic unit tests passing before advancing.',
    },
    snippet: `// Implements ELM-003 | Satisfies SYS-003 | Contract IFC-002 -> IFC-003\nexport function assignResponder(incident, shifts) { ... }`,
  },
  {
    id: 'integrate',
    step: '07',
    side: 'right',
    level: 3,
    command: '/v-integrate',
    isoProcess: { es: 'Integración del Sistema (INT)', en: 'Integration Process' },
    title: { es: 'Integración N²', en: 'N² Integration' },
    baseline: 'FBL assembly',
    gate: 'Integration Check',
    question: {
      es: '¿Funcionan en conjunto los módulos a través de las interfaces IFC-* reales?',
      en: 'Do assembled atomic modules interoperate across real IFC-* boundaries?',
    },
    artifacts: ['tests/integration/*'],
    summary: {
      es: 'Ensambla los elementos atómicos de abajo hacia arriba y ejecuta pruebas de contrato sobre cada interfaz IFC-* (esquemas, timeouts, errores, idempotencia).',
      en: 'Assembles atomic elements bottom-up and runs contract integration suites across every IFC-* interface boundary.',
    },
    pairedWith: 'architect',
    snippet: `IFC-002 Integration: IntakeAPI -> RoutingEngine\n✓ 50/50 events serialized, routed, and committed within 200 ms`,
  },
  {
    id: 'verify',
    step: '08',
    side: 'right',
    level: 2,
    command: '/v-verify',
    isoProcess: { es: 'Verificación del Sistema (VER)', en: 'Verification Process' },
    title: { es: 'Verificación VCS & RVTM', en: 'Verify (VCS & RVTM)' },
    baseline: 'FBL · 100%',
    gate: 'SVR',
    question: {
      es: '¿Construimos el sistema correctamente? (Evidencia objetiva contra cada SYS-*)',
      en: 'Did we build the system right? (Objective evidence per SYS-*)',
    },
    artifacts: ['.vblueprint/06-verification/VCS-*.md', '.vblueprint/06-verification/rvtm.md'],
    summary: {
      es: 'Ejecuta pruebas, análisis, inspecciones y demostraciones; sella las Verification Compliance Sheets (VCS-*) estilo NASA/CHSR y regenera la matriz RVTM.',
      en: 'Executes Test, Analysis, Inspection, and Demonstration evidence; closes NASA-inspired VCS-* sheets and regenerates the RVTM.',
    },
    pairedWith: 'requirements',
    snippet: `SYS-001 <- [STK-001] -> [ELM-001] -> Test -> [VCS-001] (verified: p95=94ms)\nAllocation: 100% | Verification: 100% | Broken Links: 0`,
  },
  {
    id: 'validate',
    step: '09',
    side: 'right',
    level: 1,
    command: '/v-validate',
    isoProcess: { es: 'Validación del Sistema (VAL)', en: 'Validation Process' },
    title: { es: 'Validación VAL-*', en: 'System Validation' },
    baseline: 'Release Baseline',
    gate: 'ORR',
    question: {
      es: '¿Construimos el sistema correcto para el usuario real? (Contra STK-* y ConOps)',
      en: 'Did we build the right system for real stakeholders? (Against STK-* & ConOps)',
    },
    artifacts: ['.vblueprint/07-validation/VAL-*.md'],
    summary: {
      es: 'Ejecuta escenarios operativos reales (incluidos modos degradados y caídas de red) para demostrar que se cumplen las necesidades STK-* originales.',
      en: 'Runs realistic operational scenarios—including degraded failure modes—to prove every STK-* stakeholder need is satisfied.',
    },
    pairedWith: 'needs',
    snippet: `id: VAL-002 | need_id: STK-002 | status: passed\nevidence: "Chaos drill 60s gateway blackout: 14/14 dispatches replayed FIFO"`,
  },
  {
    id: 'operate',
    step: '10',
    side: 'right',
    level: 0,
    command: '/v-gate',
    isoProcess: { es: 'Transición, Línea Base y Operación', en: 'Transition & Baseline Governance' },
    title: { es: 'Línea Base & Release', en: 'Baseline & Release' },
    baseline: 'V&V Sealed',
    gate: 'ORR Sign-off',
    question: {
      es: '¿Están cerrados todos los Gate Reviews y riesgos antes de pasar a producción?',
      en: 'Are all Stage Gates and technical risks sealed before production handover?',
    },
    artifacts: ['.vblueprint/08-governance/gates-log.md', '.vblueprint/08-governance/risk-register.md'],
    summary: {
      es: 'Registra la aprobación de las puertas SRR -> PDR -> CDR -> SVR -> ORR y deja una línea base versionada lista para iterar el siguiente ciclo en V.',
      en: 'Logs SRR -> PDR -> CDR -> SVR -> ORR gate sign-offs, sealing a Git-versioned baseline ready for the next recursive V-cycle.',
    },
    pairedWith: 'concept',
    snippet: `v-blueprint gate --dir .\n[PASSED] SRR | [PASSED] PDR | [PASSED] CDR | [PASSED] SVR | [PASSED] ORR`,
  },
];

export interface ThreadStep {
  id: string;
  badge: string;
  stage: { es: string; en: string };
  title: { es: string; en: string };
  filePath: string;
  excerpt: string;
  whyItMatters: { es: string; en: string };
}

export const DIGITAL_THREAD_STEPS: ThreadStep[] = [
  {
    id: 'idea',
    badge: 'CONOPS',
    stage: { es: '01 · Idea Original', en: '01 · Raw App Idea' },
    title: { es: 'De idea difusa a frontera del sistema', en: 'From vague idea to System Boundary' },
    filePath: '.vblueprint/01-concept/conops.md',
    excerpt: `Problem: On-call engineers miss P1 incidents during notification outages.\nBoundary: IntakeAPI + RoutingEngine + Outbox + AuditLedger.\nMOE-1: Median delivery <= 3000 ms; 0 dropped incidents.`,
    whyItMatters: {
      es: 'Evita que la IA alucine alcance infinito. Fija exactamente qué construimos y qué es externo.',
      en: 'Stops the AI from inventing unbounded scope by explicitly defining inside vs. outside the system.',
    },
  },
  {
    id: 'need',
    badge: 'STK-001',
    stage: { es: '02 · Necesidad', en: '02 · Stakeholder Need' },
    title: { es: 'Expectativa operativa + plan de validación', en: 'Operational expectation + upfront validation' },
    filePath: '.vblueprint/02-needs/STK-001.md',
    excerpt: `id: STK-001\nvalidation_method: Demonstration\nstatement: "The operations engineer needs PulseOps to route each unique critical incident to an available responder within 3000 ms."`,
    whyItMatters: {
      es: 'Separa el QUÉ necesita el usuario del CÓMO técnico y fija la prueba de aceptación desde el inicio.',
      en: 'Separates WHAT stakeholders need from HOW we implement it, locking acceptance upfront.',
    },
  },
  {
    id: 'req',
    badge: 'SYS-001',
    stage: { es: '03 · Requisito Atómico', en: '03 · Atomic Requirement' },
    title: { es: 'Obligación medible verificada con GtWR v4', en: 'Measurable obligation verified by GtWR v4' },
    filePath: '.vblueprint/03-requirements/SYS-001.md',
    excerpt: `id: SYS-001 | parent_id: STK-001 | allocation: ARC-001\nverification_method: Test\nsuccess_criteria: "200 requests return HTTP 202 at p95 <= 150 ms"\nstatement: "When a valid IncidentPayload arrives, the IntakeAPI shall return HTTP 202 within 150 ms."`,
    whyItMatters: {
      es: 'Un solo enunciado medible sin palabras vagas. Si el agente intenta meter "y" o "rápido", v-blueprint lint lo bloquea.',
      en: 'One measurable statement with zero vague words. If an agent slips in "fast" or compound actions, v-blueprint lint blocks it.',
    },
  },
  {
    id: 'arc',
    badge: 'ARC / IFC',
    stage: { es: '04 · Arquitectura & N²', en: '04 · Architecture & N²' },
    title: { es: 'Subsistemas y contrato de interfaz congelado', en: 'Subsystems & frozen interface contract' },
    filePath: '.vblueprint/04-architecture/interfaces-n2.md',
    excerpt: `ARC-001 IntakeAPI --[IFC-002: IncidentAccepted { incidentId, severity }]--> ARC-002 RoutingEngine\nError policy: HTTP 422 schema error; Dead-letter on malformed internal DTO`,
    whyItMatters: {
      es: 'Los bugs más graves de la IA viven en la frontera entre módulos. La matriz N² congela cada contrato IFC-*.',
      en: 'Most AI bugs happen at module boundaries. The N² matrix locks every IFC-* schema and timeout upfront.',
    },
  },
  {
    id: 'elm',
    badge: 'ELM-001',
    stage: { es: '05 · Elemento Atómico', en: '05 · Atomic Element' },
    title: { es: 'Mínima unidad implementable como caja negra', en: 'Smallest black-box unit for AI realization' },
    filePath: '.vblueprint/05-atomic/ELM-001.md',
    excerpt: `id: ELM-001 | architecture_id: ARC-001 | satisfies: [SYS-001]\ntarget_files: [src/intake/webhookHandler.ts, tests/intake/webhookHandler.test.ts]\nContract: Validate JSON DTO -> persist -> return HTTP 202 <= 150 ms`,
    whyItMatters: {
      es: 'La IA solo programa ~80-150 líneas con contrato exacto. Cero regresiones globales ni prompts gigantes.',
      en: 'The AI implements one ~80-150 line module against an exact contract instead of guessing across a huge prompt.',
    },
  },
  {
    id: 'vcs',
    badge: 'VCS-001',
    stage: { es: '06 · Verificación VCS', en: '06 · VCS Verification' },
    title: { es: 'Evidencia objetiva + cierre en la matriz RVTM', en: 'Objective evidence + RVTM closure' },
    filePath: '.vblueprint/06-verification/VCS-001.md',
    excerpt: `id: VCS-001 | requirement_id: SYS-001 | method: Test | status: passed\nevidence: "pnpm test:load --filter webhookHandler: 200/200 HTTP 202, p95=94ms (<=150ms)"`,
    whyItMatters: {
      es: 'Responde con hechos a "¿lo construimos bien?". Sin evidencia vinculada, SVR bloquea el avance.',
      en: 'Proves "Did we build it right?" with hard evidence. Without passing VCS evidence, SVR blocks release.',
    },
  },
  {
    id: 'val',
    badge: 'VAL-001',
    stage: { es: '07 · Validación Operativa', en: '07 · Operational Validation' },
    title: { es: 'Prueba en escenario real contra STK-001', en: 'Real operational drill against STK-001' },
    filePath: '.vblueprint/07-validation/VAL-001.md',
    excerpt: `id: VAL-001 | need_id: STK-001 | status: passed\nevidence: "Staging E2E drill DRILL-2026-11-30-A: responder paged in 1.42s median, 0 duplicates"`,
    whyItMatters: {
      es: 'Cierra el bucle completo de INCOSE: prueba que el código verificado realmente resolvió la idea original.',
      en: 'Closes the full INCOSE loop: proves the verified codebase actually solves the original stakeholder mission.',
    },
  },
];
