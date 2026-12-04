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
  // The manifest records the name used at install time; config.json may be edited later.
  const installed = manifest || config || {};
  const normalize = (text) => text.replace(/\r\n/g, '\n');
  const expected = renderTemplate(fs.readFileSync(templatePath, 'utf8'), {
    projectName: String(installed.project ?? ''),
    tailoring: String(installed.tailoring ?? ''),
  });
  return normalize(fs.readFileSync(filePath, 'utf8')) === normalize(expected);
}
