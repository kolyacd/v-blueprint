import type { Lang } from '../lib/gtwrLinter';

export interface DocSectionBlock {
  id: string;
  heading: { es: string; en: string };
  paragraphs: { es: string[]; en: string[] };
  callout?: {
    tone: 'note' | 'tip' | 'important';
    title: { es: string; en: string };
    body: { es: string; en: string };
  };
  code?: {
    filename: string;
    content: string;
  };
  table?: {
    headers: { es: string[]; en: string[] };
    rows: { es: string[][]; en: string[][] };
  };
}

export interface DocPage {
  slug: string;
  category: { es: string; en: string };
  title: { es: string; en: string };
  subtitle: { es: string; en: string };
  blocks: DocSectionBlock[];
}

export const DOC_PAGES: DocPage[] = [
  {
    slug: 'getting-started',
    category: { es: 'Primeros Pasos', en: 'Getting Started' },
    title: { es: 'Primeros Pasos con V-Blueprint', en: 'Getting Started with V-Blueprint' },
    subtitle: {
      es: 'Instala una capa determinista de Ingeniería de Sistemas INCOSE y modelo en V sobre cualquier repositorio para guiar a tu asistente de IA.',
      en: 'Layer a deterministic INCOSE Systems Engineering and V-Model workflow onto any repository to keep AI coding agents verifiable.',
    },
    blocks: [
      {
        id: 'what-is-vblueprint',
        heading: { es: '¿Qué es V-Blueprint?', en: 'What is V-Blueprint?' },
        paragraphs: {
          es: [
            'V-Blueprint adapta la arquitectura basada en archivos de AI Blueprint al rigor de la Ingeniería de Sistemas moderna (INCOSE SE Handbook 5ª ed., ISO/IEC/IEEE 15288:2023 y GtWR v4). En lugar de reemplazar tu framework de código, crea un directorio duradero `.vblueprint/` junto a tus fuentes.',
            'Cada sesión de IA lee exactamente la misma frontera del sistema, necesidades STK-*, requisitos atómicos SYS-*, contratos N² IFC-*, elementos atómicos ELM-* y hojas de verificación VCS-*.',
          ],
          en: [
            'V-Blueprint adapts the file-backed workflow ergonomics of AI Blueprint to modern Systems Engineering (INCOSE SE Handbook 5th Ed., ISO/IEC/IEEE 15288:2023, and GtWR v4). Rather than replacing your app stack, it layers a persistent `.vblueprint/` folder right inside your repo.',
            'Every fresh AI session starts with identical truth: System Boundary, STK-* needs, atomic SYS-* obligations, N² IFC-* contracts, ELM-* build units, and VCS-* verification compliance sheets.',
          ],
        },
        callout: {
          tone: 'tip',
          title: { es: 'Por qué importa en programación con IA', en: 'Why this matters for AI coding' },
          body: {
            es: 'Escribir código ya no es el cuello de botella. Lo difícil es atomizar la idea original y demostrar objetivamente que las piezas integradas cumplen lo pedido.',
            en: 'Generating code is no longer the bottleneck. Atomizing an app idea cleanly and proving with objective evidence that integrated modules satisfy every need is the hard part.',
          },
        },
      },
      {
        id: 'installation',
        heading: { es: 'Instalación en cualquier proyecto', en: 'Install in Any Project' },
        paragraphs: {
          es: [
            'Ejecuta el instalador dentro de la raíz de tu aplicación (verde/nueva o ya existente). Puedes elegir qué asistentes de código instalar: Claude Code, Google Antigravity, OpenAI Codex, GitHub Copilot y OpenCode.',
          ],
          en: [
            'Run the CLI installer from your repository root. Choose which AI coding assistants to configure: Claude Code, Google Antigravity, OpenAI Codex, GitHub Copilot, and OpenCode.',
          ],
        },
        code: {
          filename: 'terminal',
          content: `# Install .vblueprint/ and adapters directly from GitHub
npx github:kolyacd/v-blueprint init --tools antigravity,claude --yes

# Or install the CLI globally once
npm i -g github:kolyacd/v-blueprint
v-blueprint init --tools antigravity,claude --tailoring standard --yes

# Verify workspace health immediately
v-blueprint doctor --dir .
v-blueprint status --dir .`,
        },
      },
      {
        id: 'first-five-minutes',
        heading: { es: 'Tu primer bucle en V en 5 minutos', en: 'Your First V-Loop in 5 Minutes' },
        paragraphs: {
          es: [
            'Sigue el descenso izquierdo para descomponer tu idea antes de escribir lógica compleja, implementa unidad por unidad y asciende por el lado derecho sellando pruebas reales.',
          ],
          en: [
            'Walk down the left leg to decompose your idea before complex coding, realize one atomic unit at a time, and climb the right leg sealing objective evidence.',
          ],
        },
        table: {
          headers: {
            es: ['Paso', 'Comando Slash / CLI', 'Artefacto Generado'],
            en: ['Step', 'Slash / CLI Command', 'Output Artifact'],
          },
          rows: {
            es: [
              ['1. Acotar idea', '/v-concept', '01-concept/conops.md'],
              ['2. Definir necesidades', '/v-needs', '02-needs/STK-*.md'],
              ['3. Requisitos + Linter', '/v-requirements + v-blueprint lint', '03-requirements/SYS-*.md'],
              ['4. Arquitectura y Atomización', '/v-architect -> /v-atomize', 'ARC-*, IFC-*, ELM-*'],
              ['5. Código + V&V', '/v-implement -> /v-verify -> /v-validate', 'VCS-*, rvtm.md, VAL-*'],
            ],
            en: [
              ['1. Frame concept', '/v-concept', '01-concept/conops.md'],
              ['2. Capture needs', '/v-needs', '02-needs/STK-*.md'],
              ['3. Requirements + Lint', '/v-requirements + v-blueprint lint', '03-requirements/SYS-*.md'],
              ['4. Architecture & Atomize', '/v-architect -> /v-atomize', 'ARC-*, IFC-*, ELM-*'],
              ['5. Realize & V&V', '/v-implement -> /v-verify -> /v-validate', 'VCS-*, rvtm.md, VAL-*'],
            ],
          },
        },
      },
    ],
  },
  {
    slug: 'philosophy',
    category: { es: 'Metodología INCOSE', en: 'INCOSE Methodology' },
    title: { es: 'Por qué Ingeniería de Sistemas para IA', en: 'Why Systems Engineering for AI' },
    subtitle: {
      es: 'La misma disciplina de NASA, aviación y alta velocidad ferroviaria aplicada a software construido con agentes.',
      en: 'Translating aerospace, NASA, and high-speed rail verification discipline into AI-assisted software.',
    },
    blocks: [
      {
        id: 'verification-gap',
        heading: { es: 'La brecha de verificación del "Vibe Coding"', en: 'The Verification Gap in Vibe Coding' },
        paragraphs: {
          es: [
            'Los modelos de lenguaje generan miles de líneas en segundos, pero suelen fallar en dos puntos críticos: inventan suposiciones ocultas cuando un prompt es ambiguo y dan por buena una solución probando únicamente el caso feliz en aislamiento.',
            'En sistemas complejos (aeroespacial, ferrocarril, satélites), la supervivencia depende de dos preguntas separadas: ¿construimos el sistema correctamente? (Verificación) y ¿construimos el sistema correcto? (Validación).',
          ],
          en: [
            'LLMs produce thousands of lines in seconds, yet repeatedly fail in two places: silent assumptions under vague prompts, and declaring "done" after shallow happy-path checks.',
            'In safety-critical engineering, success rests on two separate questions: "Did we build the system right?" (Verification) and "Did we build the right system?" (Validation).',
          ],
        },
      },
      {
        id: 'emergence-and-boundaries',
        heading: { es: 'Emergencia y fronteras del sistema', en: 'Emergence & System Boundaries' },
        paragraphs: {
          es: [
            'Las propiedades más valiosas (o peligrosas) de una aplicación—latencia bajo picos, seguridad ante tokens manipulados, recuperación tras cortes—emergen de la interacción entre componentes, no de un archivo suelto.',
            'Por eso V-Blueprint exige definir explícitamente el System of Interest (SoI), sus sistemas externos y los contratos de interfaz (IFC-*) antes de implementar.',
          ],
          en: [
            'A system’s decisive properties—tail latency, auth resilience, recovery consistency—emerge from interactions across subsystems rather than any single file.',
            'V-Blueprint makes System of Interest (SoI) boundaries and IFC-* interface contracts first-class artifacts before code generation begins.',
          ],
        },
      },
    ],
  },
  {
    slug: 'v-model',
    category: { es: 'Metodología INCOSE', en: 'INCOSE Methodology' },
    title: { es: 'El Modelo en V Iterativo y Stage Gates', en: 'Iterative V-Model & Stage Gates' },
    subtitle: {
      es: 'Cómo descender desde la idea hasta átomos implementables y ascender probando piezas e integración sin burocracia.',
      en: 'Descending from idea to atomic black boxes and ascending through unit, interface, and mission proof without waterfall drag.',
    },
    blocks: [
      {
        id: 'left-side-planning',
        heading: { es: 'Regla de Oro: planifica el V&V en el lado izquierdo', en: 'Golden Rule: Plan V&V on the Left Leg' },
        paragraphs: {
          es: [
            'El error clásico es esperar al final para pensar en cómo probar. En el Modelo en V de INCOSE, cada nivel izquierdo define inmediatamente su pareja derecha: ConOps/STK-* define Validación (VAL-*); SYS-* fija el método y criterio de Verificación (VCS-*); ARC-* fija pruebas de integración IFC-*.',
          ],
          en: [
            'Waiting until after coding to decide how to test guarantees drift. In INCOSE’s V-Model, every left-leg artifact pairs horizontally with right-leg assurance: STK-* locks VAL-* criteria; SYS-* locks VCS-* method and threshold; ARC-* locks IFC-* integration checks.',
          ],
        },
      },
      {
        id: 'baselines-and-gates',
        heading: { es: 'Líneas Base y Puertas de Decisión (Stage Gates)', en: 'Baselines & Decision Gates' },
        paragraphs: {
          es: [
            'Las líneas base (`CBL -> SBL -> ABL -> FBL`) congelan el entendimiento compartido en Git. `v-blueprint gate` automatiza la comprobación objetiva de cada puerta antes de avanzar.',
          ],
          en: [
            'Baselines (`CBL -> SBL -> ABL -> FBL`) freeze verified shared context in Git. `v-blueprint gate` evaluates objective checklists before promoting a baseline.',
          ],
        },
        table: {
          headers: {
            es: ['Gate', 'Baseline', 'Criterio Automático en CLI'],
            en: ['Gate', 'Baseline', 'Automated CLI Criteria'],
          },
          rows: {
            es: [
              ['SRR', 'CBL → SBL (60%)', 'ConOps + STK-* + SYS-* + 0 errores GtWR + 0 huérfanos'],
              ['PDR', 'SBL → Arquitectura', 'Subsistema ARC-* + matriz N² IFC-* + 100% asignación'],
              ['CDR', 'ABL (90%)', '100% SYS-* en ELM-* atómicos + VCS-* planificados'],
              ['SVR', 'FBL (100%)', '100% VCS-* con status=passed y evidencia real'],
              ['ORR', 'Release', 'SVR en verde + 100% STK-* validados con VAL-*'],
            ],
            en: [
              ['SRR', 'CBL → SBL (60%)', 'ConOps + STK-* + SYS-* + 0 GtWR errors + 0 orphans'],
              ['PDR', 'SBL → Architecture', 'ARC-* PBS + N² IFC-* matrix + 100% SYS allocation'],
              ['CDR', 'ABL (90%)', '100% SYS-* decomposed into ELM-* + planned VCS-*'],
              ['SVR', 'FBL (100%)', '100% VCS-* passed with concrete evidence'],
              ['ORR', 'Release', 'SVR green + 100% STK-* validated via VAL-*'],
            ],
          },
        },
      },
    ],
  },
  {
    slug: 'requirements-gtwr',
    category: { es: 'Metodología INCOSE', en: 'INCOSE Methodology' },
    title: { es: 'Requisitos Atómicos y Linter GtWR v4', en: 'Atomic Requirements & GtWR v4' },
    subtitle: {
      es: 'Convierte deseos ambiguos en obligaciones singulares, medibles y verificables comprobadas por CLI.',
      en: 'Turn vague wishes into singular, measurable, verifiable "shall" obligations checked deterministically.',
    },
    blocks: [
      {
        id: 'pattern-and-rules',
        heading: { es: 'Patrón Estructurado y Reglas Clave', en: 'Structured Pattern & Core Rules' },
        paragraphs: {
          es: [
            'Un requisito bien formado describe una única obligación con sujeto activo responsable, verbo vinculante `shall`, condición explícita y métrica verificable.',
            'El comando `v-blueprint lint` implementa comprobaciones automáticas basadas en INCOSE Guide to Writing Requirements v4: patrón `R1`, voz activa `R2`, unidades `R6`, términos vagos `R7`, cláusulas de escape `R8`, listas abiertas `R9`, una sola oración `R18`, combinadores `R19`, pronombres `R24`, absolutos `R26`, verificabilidad `R34` y tiempos indefinidos `R35`.',
          ],
          en: [
            'A well-formed requirement expresses a single obligation with an active responsible entity subject, binding `shall`, explicit condition, and measurable pass/fail bound.',
            '`v-blueprint lint` enforces deterministic checks inspired by INCOSE GtWR v4: pattern `R1`, active voice `R2`, units `R6`, vague terms `R7`, escape clauses `R8`, open-ended lists `R9`, single sentence `R18`, combinators `R19`, pronouns `R24`, absolutes `R26`, verifiability `R34`, and indefinite temporals `R35`.',
          ],
        },
        code: {
          filename: '.vblueprint/03-requirements/SYS-001.md',
          content: `---
id: SYS-001
parent_id: STK-001
allocation: ARC-001
priority: high
owner: backend-lead
verification_method: Test
success_criteria: "200 requests return HTTP 202 at p95 <= 150 ms"
rationale: "Keeps intake within the 3000 ms end-to-end SLA."
statement: "When a valid IncidentPayload arrives, the IntakeAPI shall return HTTP 202 within 150 ms."
---`,
        },
      },
    ],
  },
  {
    slug: 'atomization',
    category: { es: 'Descomposición y Diseño', en: 'Decomposition & Design' },
    title: { es: 'Atomización (PBS, 7±2 e Interfaces N²)', en: 'Atomization (PBS, 7±2 & N²)' },
    subtitle: {
      es: 'Cómo trocear un sistema complejo hasta la mínima expresión implementable sin perder la cohesión global.',
      en: 'How to break a complex application into atomic black-box components without losing system-wide coherence.',
    },
    blocks: [
      {
        id: 'cognitive-span-and-atomic',
        heading: { es: 'Cuándo detener la descomposición: el elemento atómico', en: 'When to Stop: The Atomic Criterion' },
        paragraphs: {
          es: [
            'Cada nivel jerárquico del Product Breakdown Structure (`ARC-*`) respeta el límite cognitivo de `7 ± 2` elementos hermanos. Cuando un subsistema sigue siendo demasiado amplio para especificarlo como caja negra en un solo diff de IA, se vuelve a descomponer.',
            'Un elemento `ELM-*` es atómico cuando basta su contrato de entradas, salidas, invariantes y pruebas unitarias para implementarlo con total certeza y verificarlo aislado.',
          ],
          en: [
            'Every level in the Product Breakdown Structure (`ARC-*`) obeys the `7 ± 2` cognitive span bound. Any subsystem still too broad for a clear black-box spec is subdivided further.',
            'An `ELM-*` unit is atomic once its input/output contract, invariants, and unit tests suffice for clean single-diff implementation and isolated verification.',
          ],
        },
      },
      {
        id: 'n2-interfaces',
        heading: { es: 'Matriz N² para blindar fronteras', en: 'Locking Boundaries with an N² Matrix' },
        paragraphs: {
          es: [
            'Cada flecha entre subsistemas o servicios externos se documenta como una interfaz `IFC-*` explícita (esquema DTO, protocolo, errores, idempotencia y presupuesto de latencia). Así, al subir por el lado derecho (`/v-integrate`), ya existen los contratos exactos a comprobar.',
          ],
          en: [
            'Every dependency across subsystems or external APIs gets an explicit `IFC-*` contract (DTO schema, protocol, error mapping, idempotency, latency budget). On the right leg (`/v-integrate`), integration tests validate these exact contracts.',
          ],
        },
      },
    ],
  },
  {
    slug: 'verification-validation',
    category: { es: 'V&V y Trazabilidad', en: 'V&V & Traceability' },
    title: { es: 'Verificación vs. Validación y Matriz RVTM', en: 'Verification vs. Validation & RVTM' },
    subtitle: {
      es: 'De los cuatro métodos clásicos de prueba a Hojas de Cumplimiento VCS-* y cierre completo del hilo digital.',
      en: 'The four V&V methods, NASA-inspired Verification Compliance Sheets (VCS-*), and automated RVTM auditing.',
    },
    blocks: [
      {
        id: 'four-methods',
        heading: { es: 'Los 4 métodos de Verificación', en: 'The 4 Verification Methods' },
        paragraphs: {
          es: [
            'No todo en software se prueba solo con tests unitarios. INCOSE y NASA combinan cuatro métodos complementarios según la naturaleza del requisito:',
          ],
          en: [
            'Software assurance is stronger when combining all four engineering verification methods matched to each requirement type:',
          ],
        },
        table: {
          headers: {
            es: ['Método', 'Qué demuestra', 'Ejemplo Software'],
            en: ['Method', 'What It Proves', 'Software Example'],
          },
          rows: {
            es: [
              ['Test', 'Cumplimiento medido con entradas controladas y asertos exactos', 'Suite de carga p95 <= 150 ms; integridad SHA-256'],
              ['Analysis', 'Prueba por modelo matemático, simulación o análisis estático', 'Simulación determinista de 1000 turnos sin colisión'],
              ['Inspection', 'Auditoría directa de código, configuración, permisos o esquema', 'Inspección de middleware de auth delante de rutas privadas'],
              ['Demonstration', 'Operación observable en escenarios sin instrumentación invasiva', 'Inyección de fallo HTTP 503 viendo 5 reintentos backoff'],
            ],
            en: [
              ['Test', 'Measured compliance under controlled inputs & strict assertions', 'Load test proving p95 <= 150 ms; SHA-256 tamper detection'],
              ['Analysis', 'Proof via analytical model, static checking, or simulation', 'Deterministic rotation simulation across 1000 shifts'],
              ['Inspection', 'Direct audit of source code, config, IAM rules, or schema', 'Code inspection confirming global auth middleware order'],
              ['Demonstration', 'Observable functional execution in live/chaos scenarios', 'HTTP 503 fault injection showing 5 exponential retries'],
            ],
          },
        },
      },
      {
        id: 'vcs-and-rvtm',
        heading: { es: 'Hojas VCS-* y Matriz RVTM automática', en: 'VCS-* Compliance Sheets & Automated RVTM' },
        paragraphs: {
          es: [
            'Inspiradas en NASA/SP-2011-6128 y el modelo ferroviario CHSR, cada hoja `VCS-00X.md` vincula requisito `SYS-*`, elemento atómico `ELM-*`, criterio y comando/evidencia ejecutada. `v-blueprint trace --write` reconstruye automáticamente `06-verification/rvtm.md`.',
          ],
          en: [
            'Inspired by NASA/SP-2011-6128, every `VCS-00X.md` sheet binds a `SYS-*` requirement, its `ELM-*` element, success criteria, and recorded execution evidence. `v-blueprint trace --write` regenerates `06-verification/rvtm.md`.',
          ],
        },
      },
    ],
  },
  {
    slug: 'skills',
    category: { es: 'Flujo y Skills', en: 'Workflow & Skills' },
    title: { es: 'Referencia de los 13 Agent Skills', en: '13 Agent Skills Reference' },
    subtitle: {
      es: 'Arquitectura de divulgación progresiva compatible con Claude Code, Antigravity, Codex, Copilot y OpenCode.',
      en: 'Progressive-disclosure skills running seamlessly across Claude Code, Antigravity, Codex, Copilot, and OpenCode.',
    },
    blocks: [
      {
        id: 'progressive-disclosure',
        heading: { es: 'Divulgación progresiva sin saturar el contexto', en: 'Progressive Disclosure Without Context Bloat' },
        paragraphs: {
          es: [
            'Igual que AI Blueprint, cada skill vive en un archivo `SKILL.md` ligero con metadatos YAML en cabecera y pasos deterministas que se cargan únicamente al invocar ese comando slash.',
          ],
          en: [
            'Like AI Blueprint, every skill lives in a concise `SKILL.md` with YAML frontmatter so AI models only load deep instructions for the exact V-Model phase currently active.',
          ],
        },
        table: {
          headers: {
            es: ['Comando', 'Fase / Proceso', 'Salida Principal'],
            en: ['Command', 'Phase / Process', 'Primary Output'],
          },
          rows: {
            es: [
              ['/v-concept', 'BMA · Idea y Frontera', '01-concept/conops.md'],
              ['/v-needs', 'SNRD · Necesidades STK-*', '02-needs/STK-*.md'],
              ['/v-requirements', 'SRD · Requisitos GtWR', '03-requirements/SYS-*.md'],
              ['/v-architect', 'SAD · Subsistemas y N²', '04-architecture/*'],
              ['/v-atomize', 'DD · Átomos ELM-* y VCS-*', '05-atomic/ELM-*.md'],
              ['/v-implement', 'Realización código + tests', 'src/** + tests/**'],
              ['/v-integrate', 'Integración contratos IFC-*', 'tests/integration/*'],
              ['/v-verify', 'VER · Evidencia y RVTM', '06-verification/*'],
              ['/v-validate', 'VAL · Validación operativa', '07-validation/VAL-*.md'],
              ['/v-trace', 'Auditoría hilo digital', 'v-blueprint trace'],
              ['/v-gate', 'Revisión SRR..ORR', '08-governance/gates-log.md'],
              ['/v-adopt', 'Reverse-V código existente', '08-governance/reverse-gap-report.md'],
              ['/v-gap', 'Cierre de brechas legacy', 'SYS-* + ELM-* + VCS-*'],
            ],
            en: [
              ['/v-concept', 'BMA · Concept & Boundary', '01-concept/conops.md'],
              ['/v-needs', 'SNRD · Stakeholder Needs', '02-needs/STK-*.md'],
              ['/v-requirements', 'SRD · Atomic Requirements', '03-requirements/SYS-*.md'],
              ['/v-architect', 'SAD · Subsystems & N²', '04-architecture/*'],
              ['/v-atomize', 'DD · Atomic ELM-* & VCS-*', '05-atomic/ELM-*.md'],
              ['/v-implement', 'Code & Unit Realization', 'src/** + tests/**'],
              ['/v-integrate', 'IFC-* Contract Integration', 'tests/integration/*'],
              ['/v-verify', 'VER · VCS & RVTM Seal', '06-verification/*'],
              ['/v-validate', 'VAL · Operational Drills', '07-validation/VAL-*.md'],
              ['/v-trace', 'Digital Thread Audit', 'v-blueprint trace'],
              ['/v-gate', 'Stage Gate SRR..ORR', '08-governance/gates-log.md'],
              ['/v-adopt', 'Reverse-V Legacy Audit', '08-governance/reverse-gap-report.md'],
              ['/v-gap', 'Mission-Gap Remediation', 'SYS-* + ELM-* + VCS-*'],
            ],
          },
        },
      },
    ],
  },
  {
    slug: 'legacy-adoption',
    category: { es: 'Flujo y Skills', en: 'Workflow & Skills' },
    title: { es: 'Adopción de Apps Antiguas (Reverse-V)', en: 'Legacy App Adoption (Reverse-V)' },
    subtitle: {
      es: 'Recorre el Modelo en V al revés: extrae qué hace realmente hoy tu repositorio heredado y qué le falta para cumplir su propósito inicial.',
      en: 'Walk the V-Model backwards: reconstruct what your legacy repo actually does today and measure every gap against its original intent.',
    },
    blocks: [
      {
        id: 'reverse-v-workflow',
        heading: { es: 'De código real a diagnóstico de brechas', en: 'From Real Code to a Mission-Gap Verdict' },
        paragraphs: {
          es: [
            'Muchas aplicaciones en producción nacieron sin requisitos formales o derivaron de la idea original tras años de parches. En lugar de reescribir desde cero, `v-blueprint adopt` recorre la V de abajo hacia arriba: inspecciona código fuente, rutas HTTP, llamadas externas, persistencia y tests reales.',
            'Con esa cartografía as-built (`ARC-*` e `IFC-*`), compara automáticamente las capacidades probadas frente al propósito original (`--intent`) o el `README.md`, identificando objetivos faltantes, módulos sin tests (`[UNTESTED]`) y archivos monolíticos mayores de 300 líneas que conviene atomizar.',
            'El escaneo omite dependencias y carpetas de herramientas (`node_modules`, `.venv`, cualquier carpeta con `pyvenv.cfg`, las del `.gitignore` raíz), archivos generados y archivos de más de 1 MB, y el informe lo detalla en **Excluded from analysis**. Ajusta el límite con `--exclude "a,b"` o usa `--include-ignored`. Las coincidencias de intención se etiquetan `[KEYWORD EVIDENCE]` (heurística, no prueba). Si ya existe un `.vblueprint/`, el informe añade sus conteos y los ítems `[FAILED VERIFICATION]`, `[UNVERIFIED]` y `[UNVALIDATED]`; los `ARC-00N` por carpeta son provisionales.',
          ],
          en: [
            'Production apps often evolved without formal requirements or drifted away from their original mission after years of quick patches. Instead of rewriting from scratch, `v-blueprint adopt` walks the V bottom-up: inspecting real source files, HTTP routes, external calls, persistence boundaries, and automated tests.',
            'Comparing this as-built `ARC-*` / `IFC-*` reality against your `--intent` statement (or `README.md`), it flags missing mission features, untested blind spots, and non-atomic files above 300 lines ready for modular extraction.',
            'The scan skips dependency and tool folders (`node_modules`, `.venv`, any folder with a `pyvenv.cfg`, folders in the root `.gitignore`), generated files and files over 1 MB, and the report lists them under **Excluded from analysis**. Adjust the boundary with `--exclude "a,b"` or use `--include-ignored`. Intent matches are tagged `[KEYWORD EVIDENCE]` (a heuristic, not proof). When a `.vblueprint/` already exists, the report adds its counts plus `[FAILED VERIFICATION]`, `[UNVERIFIED]` and `[UNVALIDATED]` items; folder-based `ARC-00N` buckets are provisional.',
          ],
        },
        code: {
          filename: 'terminal',
          content: `# 1. Audit what the legacy app does today vs. original purpose
npx github:kolyacd/v-blueprint adopt --dir . --intent "Auth, recurring Stripe billing, CSV SLA audit" --write

# 2. Inspect generated report at .vblueprint/08-governance/reverse-gap-report.md
# 3. Close missing goals & blind spots incrementally via /v-adopt -> /v-gap -> /v-verify`,
        },
      },
    ],
  },
  {
    slug: 'cli',
    category: { es: 'CLI y Referencia', en: 'CLI & Reference' },
    title: { es: 'Referencia del CLI v-blueprint', en: 'v-blueprint CLI Reference' },
    subtitle: {
      es: 'Verificación determinista offline y en CI sin depender de la memoria del LLM.',
      en: 'Deterministic zero-dependency checks runnable locally and in CI pipelines.',
    },
    blocks: [
      {
        id: 'commands-reference',
        heading: { es: 'Comandos disponibles', en: 'Available Commands' },
        paragraphs: {
          es: [
            'Todos los comandos aceptan `--dir <ruta>` y `--json` para integrarse en scripts o pipelines de GitHub Actions.',
          ],
          en: [
            'Every command accepts `--dir <path>` and `--json` for seamless GitHub Actions CI gating.',
          ],
        },
        code: {
          filename: 'ci-workflow.yml',
          content: `# Install .vblueprint/ & AI coding skills
v-blueprint init --dir . --tools antigravity,claude --tailoring standard --yes

# Reverse-V audit on an existing/legacy codebase vs. original intent
v-blueprint adopt --dir . --intent "Auth, Stripe billing, CSV SLA audit" --write

# Validate INCOSE GtWR v4 quality across STK-* and SYS-*
v-blueprint lint --dir .

# Verify 100% digital thread & regenerate rvtm.md
v-blueprint trace --dir . --write

# Enforce Stage Gates in CI
v-blueprint gate --dir . --stage SVR
v-blueprint status --dir .`,
        },
      },
    ],
  },
  {
    slug: 'tailoring',
    category: { es: 'CLI y Referencia', en: 'CLI & Reference' },
    title: { es: 'Tailoring: Escalar el rigor (ISO/IEC 29110)', en: 'Tailoring Rigor Levels' },
    subtitle: {
      es: 'La Ingeniería de Sistemas no es burocracia fija: adapta el nivel de formalidad al riesgo de tu aplicación.',
      en: 'Systems engineering is never one-size-fits-all: scale formality to application risk and team size.',
    },
    blocks: [
      {
        id: 'three-profiles',
        heading: { es: 'Perfiles Entry, Standard y Aerospace', en: 'Entry, Standard, and Aerospace Profiles' },
        paragraphs: {
          es: [
            'Tanto la 5ª edición de INCOSE como ISO/IEC 29110 insisten en el tailoring: usar exactamente la ceremonia que reduce riesgo sin paralizar la entrega.',
          ],
          en: [
            'Both INCOSE SEH 5th Ed. and ISO/IEC 29110 emphasize tailoring: apply only the artifact depth that lowers real failure risk.',
          ],
        },
        table: {
          headers: {
            es: ['Perfil', 'Uso recomendado', 'Puertas recomendadas'],
            en: ['Profile', 'Best Fit', 'Recommended Gates'],
          },
          rows: {
            es: [
              ['entry', 'Prototipos, herramientas internas, solo devs', 'ConOps ligero + SYS-* + SVR básico'],
              ['standard', 'SaaS, APIs en producción, equipos ágiles', 'SRR -> PDR -> CDR -> SVR -> ORR completos'],
              ['aerospace', 'Salud, fintech regulada, IA crítica, hardware/IoT', 'Trazabilidad 100% + ADRs + evidencia criptográfica CI'],
            ],
            en: [
              ['entry', 'MVPs, internal tools, solo builders', 'Light ConOps + SYS-* + core SVR checks'],
              ['standard', 'Production SaaS, APIs, agile teams', 'Full SRR -> PDR -> CDR -> SVR -> ORR loop'],
              ['aerospace', 'Health, fintech, safety-critical, embedded IoT', 'Strict 100% RVTM + ADRs + signed CI evidence'],
            ],
          },
        },
      },
    ],
  },
  {
    slug: 'worked-example',
    category: { es: 'CLI y Referencia', en: 'CLI & Reference' },
    title: { es: 'Caso Práctico: PulseOps Dispatch', en: 'Worked Example: PulseOps Dispatch' },
    subtitle: {
      es: 'Recorre el ejemplo completo incluido en examples/smart-dispatch-app con 100/100 en GtWR y 5/5 Stage Gates en verde.',
      en: 'Explore the complete bundled workspace in examples/smart-dispatch-app hitting 100/100 GtWR score and 5/5 green gates.',
    },
    blocks: [
      {
        id: 'run-pulseops',
        heading: { es: 'Audita PulseOps ahora mismo en local', en: 'Audit PulseOps Locally Right Now' },
        paragraphs: {
          es: [
            'El repositorio incluye un proyecto completo ya modelado de principio a fin (`examples/smart-dispatch-app/.vblueprint/`): 3 necesidades `STK-*`, 6 requisitos `SYS-*`, 4 subsistemas `ARC-*`, 4 contratos N² `IFC-*`, 6 módulos atómicos `ELM-*`, 6 hojas `VCS-*` (usando Test, Analysis, Inspection y Demonstration) y 3 validaciones `VAL-*`.',
          ],
          en: [
            'This monorepo bundles a complete end-to-end workspace (`examples/smart-dispatch-app/.vblueprint/`): 3 `STK-*` needs, 6 `SYS-*` requirements, 4 `ARC-*` subsystems, 4 `IFC-*` N² contracts, 6 atomic `ELM-*` elements, 6 `VCS-*` sheets spanning all four verification methods, and 3 `VAL-*` validations.',
          ],
        },
        code: {
          filename: 'terminal',
          content: `pnpm run verify:example

# Output:
# Digital Thread: Allocation=100% | Verification=100% | Validation=100%
# Checked 9 items | Avg Score: 100/100 | Errors: 0 | Warnings: 0
# Stage Gates (5/5): SRR:OK  PDR:OK  CDR:OK  SVR:OK  ORR:OK`,
        },
      },
    ],
  },
];

export function getLocalizedText<T extends { es: string; en: string }>(obj: T, lang: Lang): string {
  return obj[lang];
}
