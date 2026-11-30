export type Lang = 'es' | 'en';

export interface GtwrFinding {
  rule: string;
  severity: 'error' | 'warning';
  message: { es: string; en: string };
}

export interface GtwrResult {
  score: number;
  errors: number;
  warnings: number;
  findings: GtwrFinding[];
}

const VAGUE_TERMS = [
  'some',
  'any',
  'several',
  'many',
  'almost',
  'approximately',
  'about',
  'flexible',
  'efficient',
  'effective',
  'appropriate',
  'sufficient',
  'adequate',
  'reasonable',
  'fast',
  'user-friendly',
  'intuitive',
  'easy',
  'seamless',
  'robust',
  'typical',
  'rápido',
  'fácil',
  'intuitivo',
  'flexible',
  'adecuado',
  'suficiente',
  'óptimo',
];

const ESCAPE_CLAUSES = [
  'where possible',
  'as appropriate',
  'if necessary',
  'to the extent practical',
  'as required',
  'if practicable',
  'cuando sea posible',
  'según corresponda',
  'si es necesario',
  'en la medida de lo posible',
];

const OPEN_ENDED = [
  'including but not limited to',
  'and so on',
  'among others',
  'etc.',
  'etc',
  'y demás',
  'entre otros',
];

const PRONOUNS = ['it', 'its', 'they', 'them', 'their', 'this', 'these', 'those', 'ello', 'esto', 'estos'];

const ABSOLUTES = ['100%', 'always', 'never', 'zero defects', 'all users', 'every user', 'siempre', 'nunca'];

const INDEFINITE_TEMPORAL = [
  'eventually',
  'instantaneous',
  'instantaneously',
  'simultaneous',
  'as soon as possible',
  'immediately',
  'inmediatamente',
  'eventualmente',
  'lo antes posible',
];

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function findTerms(text: string, terms: string[]) {
  const hits: string[] = [];
  for (const term of terms) {
    const regex = term.endsWith('%')
      ? new RegExp(`(^|\\s)${escapeRegex(term)}(?=\\s|[.,;]|$)`, 'i')
      : new RegExp(`\\b${escapeRegex(term)}\\b`, 'i');
    if (regex.test(text)) hits.push(term);
  }
  return hits;
}

export function lintRequirementInteractive(
  statement: string,
  meta: { hasParent?: boolean; hasMethod?: boolean; hasCriteria?: boolean } = {
    hasParent: true,
    hasMethod: true,
    hasCriteria: true,
  },
): GtwrResult {
  const trimmed = statement.trim();
  const findings: GtwrFinding[] = [];

  const add = (rule: string, severity: 'error' | 'warning', es: string, en: string) => {
    findings.push({ rule, severity, message: { es, en } });
  };

  if (!trimmed) {
    add('R1', 'error', 'Escribe un enunciado normativo para analizarlo.', 'Enter a requirement statement to analyze.');
    return { score: 0, errors: 1, warnings: 0, findings };
  }

  if (!/\b(shall|deberá)\b/i.test(trimmed)) {
    add(
      'R1',
      'error',
      'Falta el verbo vinculante "shall" (o "deberá") que convierte un deseo en obligación verificable.',
      'Missing binding modal verb "shall" required for formal system obligations.',
    );
  }

  if (/\b(shall\s+be\s+[a-z]+ed|deberá\s+ser\s+[a-z]+do)\b/i.test(trimmed)) {
    add(
      'R2',
      'error',
      'Voz pasiva detectada. Usa voz activa nombrando al subsistema o entidad responsable como sujeto.',
      'Passive voice detected. Use active voice naming the responsible subsystem as subject.',
    );
  }

  const vague = findTerms(trimmed, VAGUE_TERMS);
  if (vague.length > 0) {
    add(
      'R7',
      'error',
      `Términos vagos e inverificables (${vague.join(', ')}). Sustitúyelos por umbrales numéricos medibles.`,
      `Vague unverifiable terms (${vague.join(', ')}). Replace with measurable numeric bounds.`,
    );
  }

  const esc = findTerms(trimmed, ESCAPE_CLAUSES);
  if (esc.length > 0) {
    add(
      'R8',
      'error',
      `Cláusula de escape detectada (${esc.join(', ')}). Elimina ambigüedades condicionales abiertas.`,
      `Escape clause detected (${esc.join(', ')}). Remove open-ended opt-out wording.`,
    );
  }

  const open = findTerms(trimmed, OPEN_ENDED);
  if (open.length > 0) {
    add(
      'R9',
      'error',
      `Lista abierta detectada (${open.join(', ')}). Enumera explícitamente todos los casos.`,
      `Open-ended clause detected (${open.join(', ')}). Enumerate every case explicitly.`,
    );
  }

  const sentenceEnds = trimmed.replace(/\d+\.\d+/g, '').replace(/etc\./gi, '').match(/[.!?](?=\s+[A-ZÁÉÍÓÚ]|$)/g) || [];
  if (sentenceEnds.length > 1) {
    add(
      'R18',
      'error',
      'Múltiples oraciones detectadas. Mantén un único pensamiento atómico por requisito.',
      'Multiple sentences detected. Keep one single-thought sentence per requirement.',
    );
  }

  const afterShall = trimmed.split(/\b(?:shall|deberá)\b/i)[1] || '';
  if (/\s+(?:and|or|then|unless|y|o|entonces)\s+/i.test(afterShall)) {
    add(
      'R19',
      'error',
      'Combinador tras "shall/deberá" indica requisito compuesto. Atomízalo en requisitos separados.',
      'Combinator after "shall" indicates compound obligations. Atomize into separate SYS-* requirements.',
    );
  }

  if (/[()]/.test(trimmed)) {
    add(
      'R21',
      'warning',
      'Evita paréntesis "(...)" en el enunciado; mueve aclaraciones a atributos o al glosario.',
      'Avoid parentheses "(...)" inside statements; move rationale to attributes or glossary.',
    );
  }

  const pron = findTerms(trimmed, PRONOUNS);
  if (pron.length > 0) {
    add(
      'R24',
      'error',
      `Pronombre ambiguo (${pron.join(', ')}). Repite el sustantivo exacto del glosario.`,
      `Ambiguous pronoun (${pron.join(', ')}). Repeat the exact noun from the glossary.`,
    );
  }

  const abs = findTerms(trimmed, ABSOLUTES);
  if (abs.length > 0) {
    add(
      'R26',
      'error',
      `Absoluto imposible de probar (${abs.join(', ')}). Especifica tolerancias reales (ej. 99.9%).`,
      `Unachievable absolute (${abs.join(', ')}). Specify bounded tolerances (e.g., 99.9%).`,
    );
  }

  const temp = findTerms(trimmed, INDEFINITE_TEMPORAL);
  if (temp.length > 0) {
    add(
      'R35',
      'error',
      `Palabra temporal indefinida (${temp.join(', ')}). Usa cotas explícitas (ej. <= 150 ms).`,
      `Indefinite temporal word (${temp.join(', ')}). Define explicit time bounds (e.g., <= 150 ms).`,
    );
  }

  if (meta.hasParent === false) {
    add('ATTR-A2', 'error', 'Falta trazabilidad ascendente (parent_id -> STK-*).', 'Missing parent trace (parent_id -> STK-*).');
  }
  if (meta.hasMethod === false || meta.hasCriteria === false) {
    add(
      'R34',
      'error',
      'Falta método de verificación (Test/Demo/Analysis/Inspection) o criterio objetivo de éxito.',
      'Missing verification method or objective success criteria.',
    );
  }

  const errors = findings.filter((f) => f.severity === 'error').length;
  const warnings = findings.filter((f) => f.severity === 'warning').length;
  const score = Math.max(0, 100 - errors * 20 - warnings * 8);
  return { score, errors, warnings, findings };
}

export interface LinterPreset {
  id: string;
  label: { es: string; en: string };
  statement: string;
  rewrite: string;
  meta: { hasParent: boolean; hasMethod: boolean; hasCriteria: boolean };
}

export const LINTER_PRESETS: LinterPreset[] = [
  {
    id: 'vibe',
    label: { es: 'Prompt "Vibe Coding" ambiguo', en: 'Ambiguous "Vibe Coding" Prompt' },
    statement:
      'The backend should be fast, user-friendly and always respond immediately where possible, including but not limited to JSON errors.',
    rewrite: 'When a valid IncidentPayload arrives, the IntakeAPI shall return HTTP 202 within 150 ms.',
    meta: { hasParent: false, hasMethod: false, hasCriteria: false },
  },
  {
    id: 'compound',
    label: { es: 'Requisito compuesto sin atomizar', en: 'Compound Non-Atomic Requirement' },
    statement:
      'The RoutingEngine shall validate shifts and notify responders via Slack or email and record it in the database.',
    rewrite: 'When an IncidentAccepted event enters the queue, the RoutingEngine shall assign 1 responder within 200 ms.',
    meta: { hasParent: true, hasMethod: true, hasCriteria: true },
  },
  {
    id: 'passive',
    label: { es: 'Voz pasiva + absoluto 100%', en: 'Passive Voice + 100% Absolute' },
    statement: 'All alerts shall be delivered by the system with 100% reliability.',
    rewrite: 'When a notification gateway returns HTTP 503, the NotificationBroker shall retry delivery up to 5 attempts.',
    meta: { hasParent: true, hasMethod: true, hasCriteria: false },
  },
  {
    id: 'clean',
    label: { es: 'Requisito INCOSE atómico (100/100)', en: 'Clean Atomic INCOSE Requirement (100/100)' },
    statement: 'When an incident state transition commits, the AuditLedger shall append a SHA-256 chained entry within 25 ms.',
    rewrite: 'When an incident state transition commits, the AuditLedger shall append a SHA-256 chained entry within 25 ms.',
    meta: { hasParent: true, hasMethod: true, hasCriteria: true },
  },
];
