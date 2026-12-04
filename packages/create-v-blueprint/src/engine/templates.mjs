import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const TEMPLATES_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'templates');

/**
 * @param {string} content
 * @param {{ projectName: string, tailoring: string }} values
 */
export function renderTemplate(content, { projectName, tailoring }) {
  // Replacer functions keep `$&`-style sequences in a project name literal.
  return content
    .replaceAll('__PROJECT_NAME__', () => projectName)
    .replaceAll('__TAILORING__', () => tailoring);
}

/**
 * True when an installed `.vblueprint/` file still holds the exact text `init` wrote,
 * meaning it is sample content and says nothing about the project.
 * @param {{ blueprintDir: string, config: any, manifest: any }} workspace
 * @param {string} filePath
 */
export function isUntouchedTemplate({ blueprintDir, config, manifest }, filePath) {
  const templatePath = path.join(TEMPLATES_DIR, path.relative(blueprintDir, filePath));
  if (!fs.existsSync(templatePath) || !fs.existsSync(filePath)) return false;
  const normalize = (text) => text.replace(/\r\n/g, '\n');
  const template = fs.readFileSync(templatePath, 'utf8');
  const installed = normalize(fs.readFileSync(filePath, 'utf8'));
  // Either record can drift from the text on disk: config.json may be edited, and
  // running init again rewrites the manifest while keeping the existing files.
  return [manifest, config].filter(Boolean).some((record) => {
    const expected = renderTemplate(template, {
      projectName: String(record.project ?? ''),
      tailoring: String(record.tailoring ?? ''),
    });
    return installed === normalize(expected);
  });
}
