const VALID_VERIFICATION_METHODS = new Set(['Test', 'Demonstration', 'Analysis', 'Inspection']);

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
  'relevant',
  'significant',
  'minimal',
  'optimal',
  'best-effort',
];

const ESCAPE_CLAUSES = [
  'where possible',
  'as appropriate',
  'if necessary',
  'to the extent practical',
  'as required',
  'if practicable',
  'as much as possible',
  'as little as possible',
  'if applicable',
];

const OPEN_ENDED_CLAUSES = [
  'including but not limited to',
  'and so on',
  'among others',
  'etc.',
  'etc',
];

const SUPERFLUOUS_INFINITIVES = [
  'be able to',
  'be capable of',
  'be designed to',
  'enable the',
  'allow the',
];

const PRONOUNS = ['it', 'its', 'they', 'them', 'their', 'this', 'these', 'those', 'he', 'she'];

const ABSOLUTES = ['100%', 'always', 'never', 'zero defects', 'all users', 'every user', 'every time'];

const INDEFINITE_TEMPORAL = [
  'eventually',
  'instantaneous',
  'instantaneously',
  'simultaneous',
  'simultaneously',
  'as soon as possible',
  'immediately',
  'at last',
];

const PREMATURE_SOLUTION_TERMS = [
  'react',
  'next.js',
  'nextjs',
  'postgres',
  'postgresql',
  'mongodb',
  'redis',
  'kafka',
  'aws lambda',
  'kubernetes',
  'docker',
  'tailwind',
];

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function findPhraseMatches(text, phrases) {
  const lower = text.toLowerCase();
  const hits = [];
  for (const phrase of phrases) {
    const regex = new RegExp(`\\b${escapeRegex(phrase)}\\b`, 'i');
    if (regex.test(lower)) {
      hits.push(phrase);
    }
  }
  return hits;
}

function findExactTokens(text, tokens) {
  const hits = [];
  for (const token of tokens) {
    const regex = token.endsWith('%')
      ? new RegExp(`(^|\\s)${escapeRegex(token)}(?=\\s|[.,;]|$)`, 'i')
      : new RegExp(`\\b${escapeRegex(token)}\\b`, 'i');
    if (regex.test(text)) {
      hits.push(token);
    }
  }
  return hits;
}

/**
 * Lint a single need or requirement statement against INCOSE GtWR v4 inspired rules.
 * @param {string} statement
 * @param {Record<string, any>} [meta]
 * @param {{ kind?: 'need' | 'requirement' }} [options]
 */
export function lintRequirementStatement(statement, meta = {}, options = {}) {
  const findings = [];
  const kind = options.kind ?? (String(meta.id || '').startsWith('STK-') ? 'need' : 'requirement');
  const trimmed = (statement || '').trim();

  const add = (rule, severity, message, detail = '') => {
    findings.push({ rule, severity, message, detail });
  };

  if (!trimmed) {
    add('R1', 'error', 'Missing normative statement text.');
    return { score: 0, errors: 1, warnings: 0, findings };
  }

  // R1: Structured pattern ("The <entity> shall..." or "When ..., the <entity> shall...")
  if (kind === 'requirement') {
    if (!/\bshall\b/i.test(trimmed)) {
      add('R1', 'error', 'Requirement must use the binding modal verb "shall".');
    }
    const startsValid = /^(The\s+[A-Z0-9_-]|When\s+|While\s+|If\s+)/i.test(trimmed);
    if (!startsValid) {
      add(
        'R1',
        'warning',
        'Use a structured INCOSE pattern: "The <entity> shall ..." or "When <trigger>, the <entity> shall ...".',
      );
    }
  } else if (!/\b(?:need|needs|shall|must)\b/i.test(trimmed)) {
    add('R1', 'warning', 'Stakeholder need should state an explicit expectation (e.g., "needs" or "shall").');
  }

  // R2: Active voice
  if (/\bshall\s+be\s+[a-z]+ed\b/i.test(trimmed) || /\bis\s+to\s+be\b/i.test(trimmed)) {
    add('R2', 'error', 'Passive voice detected ("shall be <verb>ed"). Identify the active responsible entity.');
  }

  // R6: Numeric values without units
  const bareNumbers = [...trimmed.matchAll(/\b(\d+(?:\.\d+)?)\b(?!\s*(?:ms|s|sec|seconds|min|minutes|h|hours|days|%|percent|bytes|kb|mb|gb|tb|req\/s|rps|items|retries|records|entries|concurrent|requests|users|ports|bits|http|responder|responders|attempt|attempts))/gi)];
  const meaningfulBareNumbers = bareNumbers.filter((m) => {
    const idx = m.index ?? 0;
    const prefix = trimmed.slice(Math.max(0, idx - 12), idx);
    // Ignore IDs, versions, RFC/HTTP status codes, SHA hashes, timestamps
    return !/(?:SYS-|STK-|ARC-|ELM-|IFC-|VCS-|VAL-|HTTP\/|HTTP\s+|SHA-|TLS\s+|v|UTC|\.)\s*$/i.test(prefix);
  });
  if (meaningfulBareNumbers.length > 0 && kind === 'requirement') {
    add(
      'R6',
      'warning',
      `Verify all quantities include explicit units of measure (${meaningfulBareNumbers.map((m) => m[1]).join(', ')}).`,
    );
  }

  // R7: Vague terms
  const vagueHits = findPhraseMatches(trimmed, VAGUE_TERMS);
  if (vagueHits.length > 0) {
    add('R7', 'error', `Vague or subjective terms detected: ${vagueHits.join(', ')}. Replace with measurable bounds.`);
  }

  // R8: Escape clauses
  const escapeHits = findPhraseMatches(trimmed, ESCAPE_CLAUSES);
  if (escapeHits.length > 0) {
    add('R8', 'error', `Escape clause detected: ${escapeHits.join(', ')}. Remove ambiguous opt-out wording.`);
  }

  // R9: Open-ended clauses
  const openHits = findPhraseMatches(trimmed, OPEN_ENDED_CLAUSES);
  if (openHits.length > 0) {
    add('R9', 'error', `Open-ended clause detected: ${openHits.join(', ')}. Enumerate every case explicitly.`);
  }

  // R10: Superfluous infinitives
  const infHits = findPhraseMatches(trimmed, SUPERFLUOUS_INFINITIVES);
  if (infHits.length > 0) {
    add('R10', 'warning', `Superfluous infinitive phrase detected: ${infHits.join(', ')}. State the action directly.`);
  }

  // R16: Avoid negative phrasing
  if (/\bshall\s+not\b/i.test(trimmed)) {
    add('R16', 'warning', 'Avoid "shall not" where positive bounded behavior can be specified.');
  }

  // R17: Oblique symbol outside units
  const sanitizedUnits = trimmed.replace(/\b(?:ms\/req|req\/s|km\/h|MB\/s|KB\/s|GB\/s|HTTP\/1\.1|HTTP\/2|HTTP\/3|UTF-8)\b/gi, '');
  if (sanitizedUnits.includes('/')) {
    add('R17', 'error', 'Avoid oblique slash "/" outside standard units. Use explicit logical operators or separate statements.');
  }

  // R18: Single-thought sentence
  const sentenceEnds = trimmed.replace(/\d+\.\d+/g, '').replace(/etc\./gi, '').match(/[.!?](?=\s+[A-Z]|$)/g) || [];
  if (sentenceEnds.length > 1) {
    add('R18', 'error', 'Multiple sentences detected. Keep one single-thought sentence per requirement.');
  }

  // R19: Combinators after "shall"
  const afterShall = trimmed.split(/\bshall\b/i)[1] || '';
  if (/\s+(?:and|or|then|unless|as well as|however|otherwise)\s+/i.test(afterShall)) {
    add(
      'R19',
      'error',
      'Combinator ("and", "or", "then", "unless") after "shall" suggests compound actions. Split into atomic requirements.',
    );
  }

  // R21: Parentheses
  if (/[()]/.test(trimmed)) {
    add('R21', 'warning', 'Avoid parentheses "(...)" in requirement statements; integrate or move rationale to attributes.');
  }

  // R24: Pronouns
  const pronounHits = findExactTokens(trimmed, PRONOUNS);
  if (pronounHits.length > 0) {
    add('R24', 'error', `Pronoun detected (${pronounHits.join(', ')}). Repeat the explicit noun from the glossary.`);
  }

  // R26: Unachievable absolutes
  const absHits = findExactTokens(trimmed, ABSOLUTES);
  if (absHits.length > 0) {
    add('R26', 'error', `Unachievable absolute detected (${absHits.join(', ')}). Specify bounded tolerances (e.g., 99.9%).`);
  }

  // R31: Solution-free check unless marked design_constraint
  if (!meta.design_constraint) {
    const solHits = findPhraseMatches(trimmed, PREMATURE_SOLUTION_TERMS);
    if (solHits.length > 0) {
      add(
        'R31',
        'warning',
        `Implementation technology referenced (${solHits.join(', ')}). Keep requirements solution-free or set design_constraint: true.`,
      );
    }
  }

  // R35: Indefinite temporal keywords
  const tempHits = findPhraseMatches(trimmed, INDEFINITE_TEMPORAL);
  if (tempHits.length > 0) {
    add('R35', 'error', `Indefinite temporal term detected (${tempHits.join(', ')}). Define numeric time bounds (e.g., <= 200 ms).`);
  }

  // R34 / Mandatory attributes check when metadata is provided
  if (meta && Object.keys(meta).length > 0 && kind === 'requirement') {
    if (!meta.rationale) {
      add('ATTR-A1', 'warning', 'Missing required attribute: rationale.');
    }
    if (!meta.parent_id && !meta.parent) {
      add('ATTR-A2', 'error', 'Missing required attribute: parent_id (trace to STK-* or parent SYS-*).');
    }
    const method = meta.verification_method;
    if (!method || !VALID_VERIFICATION_METHODS.has(String(method))) {
      add(
        'R34',
        'error',
        'Missing or invalid verification_method. Must be one of: Test, Demonstration, Analysis, Inspection.',
      );
    }
    if (!meta.success_criteria) {
      add('R34', 'error', 'Missing objective success_criteria for verification.');
    }
    if (!meta.owner) {
      add('ATTR-A19', 'warning', 'Missing required attribute: owner.');
    }
    if (!meta.priority) {
      add('ATTR-A34', 'warning', 'Missing required attribute: priority.');
    }
  }

  const errors = findings.filter((f) => f.severity === 'error').length;
  const warnings = findings.filter((f) => f.severity === 'warning').length;
  const score = Math.max(0, 100 - errors * 20 - warnings * 8);

  return { score, errors, warnings, findings };
}

/**
 * Lint a full workspace set of needs and requirements (including set-level C11 uniqueness checks).
 * @param {{ needs?: any[], requirements?: any[] }} workspace
 */
export function lintWorkspaceRequirements(workspace) {
  const results = [];
  const seenIds = new Map();
  const seenStatements = new Map();

  const items = [
    ...(workspace.needs || []).map((n) => ({ ...n, kind: 'need' })),
    ...(workspace.requirements || []).map((r) => ({ ...r, kind: 'requirement' })),
  ];

  for (const item of items) {
    const res = lintRequirementStatement(item.statement, item.meta, { kind: item.kind });

    if (seenIds.has(item.id)) {
      res.findings.push({
        rule: 'SET-C11',
        severity: 'error',
        message: `Duplicate identifier "${item.id}" also used in ${seenIds.get(item.id)}.`,
        detail: '',
      });
    } else {
      seenIds.set(item.id, item.fileName);
    }

    const normalizedStmt = (item.statement || '').trim().toLowerCase();
    if (normalizedStmt) {
      if (seenStatements.has(normalizedStmt)) {
        res.findings.push({
          rule: 'SET-C11',
          severity: 'warning',
          message: `Duplicate statement matches ${seenStatements.get(normalizedStmt)}.`,
          detail: '',
        });
      } else {
        seenStatements.set(normalizedStmt, item.id);
      }
    }

    const errors = res.findings.filter((f) => f.severity === 'error').length;
    const warnings = res.findings.filter((f) => f.severity === 'warning').length;
    const score = Math.max(0, 100 - errors * 20 - warnings * 8);

    results.push({
      id: item.id,
      kind: item.kind,
      fileName: item.fileName,
      statement: item.statement,
      score,
      errors,
      warnings,
      findings: res.findings,
    });
  }

  const totalErrors = results.reduce((sum, r) => sum + r.errors, 0);
  const totalWarnings = results.reduce((sum, r) => sum + r.warnings, 0);
  const averageScore =
    results.length === 0
      ? 100
      : Math.round(results.reduce((sum, r) => sum + r.score, 0) / results.length);

  return {
    totalChecked: results.length,
    totalErrors,
    totalWarnings,
    averageScore,
    passed: totalErrors === 0,
    results,
  };
}
