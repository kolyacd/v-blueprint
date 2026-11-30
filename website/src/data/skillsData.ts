export type SkillPhase = 'left' | 'build' | 'right' | 'governance';

export interface SkillCardData {
  id: string;
  command: string;
  phase: SkillPhase;
  badge: string;
  title: { es: string; en: string };
  description: { es: string; en: string };
  output: string;
}

export const SKILLS_DATA: SkillCardData[] = [
  {
    id: 'concept',
    command: '/v-concept',
    phase: 'left',
    badge: 'BMA · CBL',
    title: { es: 'Concepto y Frontera', en: 'Concept & Boundary' },
    description: {
      es: 'Transforma una idea inicial en ConOps, modos de operación y frontera clara del System of Interest.',
      en: 'Turns an initial idea into a ConOps, operational modes, and crisp System of Interest boundary.',
    },
    output: '01-concept/conops.md',
  },
  {
    id: 'needs',
    command: '/v-needs',
    phase: 'left',
    badge: 'SNRD · CBL→SBL',
    title: { es: 'Necesidades & Validación', en: 'Needs & Validation Plan' },
    description: {
      es: 'Identifica stakeholders, redacta necesidades STK-* sin sesgo técnico y fija criterios VAL-* iniciales.',
      en: 'Captures stakeholders, solution-free STK-* needs, and upfront VAL-* acceptance criteria.',
    },
    output: '02-needs/STK-*.md',
  },
  {
    id: 'requirements',
    command: '/v-requirements',
    phase: 'left',
    badge: 'SRD · SBL (60%)',
    title: { es: 'Requisitos INCOSE', en: 'Atomic Requirements' },
    description: {
      es: 'Deriva requisitos SYS-* atómicos conformes a GtWR v4 con método de verificación Test/Demo/Analysis/Inspection.',
      en: 'Derives atomic GtWR v4 compliant SYS-* statements with upfront Test/Demo/Analysis/Inspection criteria.',
    },
    output: '03-requirements/SYS-*.md',
  },
  {
    id: 'architect',
    command: '/v-architect',
    phase: 'left',
    badge: 'SAD · PDR',
    title: { es: 'Arquitectura & N²', en: 'Architecture & N²' },
    description: {
      es: 'Define subsistemas ARC-* (regla 7 ± 2) y congela contratos de interfaz IFC-* entre pares.',
      en: 'Defines ARC-* subsystems (7 ± 2 span) and freezes peer IFC-* interface contracts.',
    },
    output: '04-architecture/interfaces-n2.md',
  },
  {
    id: 'atomize',
    command: '/v-atomize',
    phase: 'left',
    badge: 'DD · ABL (90%)',
    title: { es: 'Atomización de Diseño', en: 'Design Atomization' },
    description: {
      es: 'Parte cada subsistema en unidades ELM-* implementables en 1 diff y pre-genera sus hojas VCS-*.',
      en: 'Breaks subsystems down into single-diff ELM-* black boxes and pre-stages VCS-* sheets.',
    },
    output: '05-atomic/ELM-*.md',
  },
  {
    id: 'implement',
    command: '/v-implement',
    phase: 'build',
    badge: 'IMP · Realization',
    title: { es: 'Implementación Trazable', en: 'Traceable Build' },
    description: {
      es: 'Construye un ELM-* cada vez con código limpio, etiquetas SYS-*/ELM-* y tests unitarios deterministas.',
      en: 'Builds one ELM-* at a time with clean diffs, inline requirement tags, and deterministic unit tests.',
    },
    output: 'src/** + tests/**',
  },
  {
    id: 'integrate',
    command: '/v-integrate',
    phase: 'build',
    badge: 'INT · Interfaces',
    title: { es: 'Integración de Contratos', en: 'Interface Integration' },
    description: {
      es: 'Ensambla módulos bottom-up y valida serialización, errores y latencias sobre cada frontera IFC-*.',
      en: 'Assembles modules bottom-up and verifies schemas, errors, and latencies across every IFC-* link.',
    },
    output: 'tests/integration/*',
  },
  {
    id: 'verify',
    command: '/v-verify',
    phase: 'right',
    badge: 'VER · SVR (FBL)',
    title: { es: 'Verificación VCS & RVTM', en: 'Verify & RVTM Seal' },
    description: {
      es: 'Prueba "¿lo construimos bien?", adjunta evidencia objetiva en VCS-* y regenera la matriz RVTM.',
      en: 'Proves "Did we build it right?", captures VCS-* objective evidence, and regenerates RVTM.',
    },
    output: '06-verification/rvtm.md',
  },
  {
    id: 'validate',
    command: '/v-validate',
    phase: 'right',
    badge: 'VAL · ORR',
    title: { es: 'Validación Operativa', en: 'Operational Validation' },
    description: {
      es: 'Prueba "¿construimos el sistema correcto?" mediante escenarios reales contra ConOps y STK-*.',
      en: 'Proves "Did we build the right system?" via live scenarios against ConOps and STK-*.',
    },
    output: '07-validation/VAL-*.md',
  },
  {
    id: 'trace',
    command: '/v-trace',
    phase: 'governance',
    badge: 'Digital Thread',
    title: { es: 'Auditoría de Hilo Digital', en: 'Digital Thread Audit' },
    description: {
      es: 'Ejecuta linter GtWR + RVTM para detectar requisitos huérfanos, módulos sin asignar o enlaces rotos.',
      en: 'Runs GtWR linter + RVTM check to surface orphan requirements, unallocated modules, and broken links.',
    },
    output: 'v-blueprint trace',
  },
  {
    id: 'gate',
    command: '/v-gate',
    phase: 'governance',
    badge: 'Stage Gates',
    title: { es: 'Puertas de Decisión', en: 'Stage Gate Sign-off' },
    description: {
      es: 'Evalúa SRR -> PDR -> CDR -> SVR -> ORR, revisa riesgos y congela líneas base en Git.',
      en: 'Evaluates SRR -> PDR -> CDR -> SVR -> ORR readiness, audits risks, and freezes Git baselines.',
    },
    output: '08-governance/gates-log.md',
  },
  {
    id: 'adopt',
    command: '/v-adopt',
    phase: 'governance',
    badge: 'Reverse-V · Legacy',
    title: { es: 'Reverse-V y Brecha de Propósito', en: 'Reverse-V Legacy Audit' },
    description: {
      es: 'Escanea un repo antiguo abajo-arriba, reconstruye ARC-*/IFC-*, detecta qué hace hoy y qué le falta frente al propósito original.',
      en: 'Scans a legacy repo bottom-up, maps As-Built ARC-*/IFC-*, and reports what is missing vs. original intent.',
    },
    output: '08-governance/reverse-gap-report.md',
  },
  {
    id: 'gap',
    command: '/v-gap',
    phase: 'governance',
    badge: 'Remediation · SBL',
    title: { es: 'Cierre de Brechas Legacy', en: 'Mission-Gap Closure' },
    description: {
      es: 'Convierte el reverse-gap-report.md en requisitos SYS-*, átomos ELM-* y hojas VCS-* para cerrar la brecha sin romper lo existente.',
      en: 'Turns reverse-gap-report.md into atomic SYS-*, ELM-*, and VCS-* work units without regressions.',
    },
    output: 'SYS-* + ELM-* + VCS-*',
  },
];
