import { ButtonItem, CompatibilityResult, CompatibilityStatus, ComponentType, RowItem, SignatureItem } from '../types';
import { checkCompatibility } from './compatibilityChecker';

export interface Readiness {
  /** Things that would look wrong or broken in the email. */
  problems: string[];
  /** Worth knowing, but nothing the person needs to fix. */
  notes: CompatibilityResult[];
}

const BLOCKING_CHECKS = new Set(['inline-svg', 'table-layout', 'css-position']);
const NOISE_CHECKS = new Set(['responsive-max-width']);

function buttonsWithoutLinks(rows: RowItem[]): ButtonItem[] {
  const found: ButtonItem[] = [];
  const visit = (items: SignatureItem[]) => {
    for (const item of items) {
      if (item.type === ComponentType.Row || item.type === ComponentType.Container) item.cells.forEach(c => visit(c.items));
      else if (item.type === ComponentType.Button && !(item.link || '').trim()) found.push(item);
    }
  };
  rows.forEach(row => row.cells.forEach(cell => visit(cell.items)));
  return found;
}

/** Checks a finished signature (already filled in) before it's copied or downloaded. */
export function checkReadiness(resolvedRows: RowItem[], html: string): Readiness {
  const problems: string[] = [];
  if (resolvedRows.length === 0) problems.push('The signature is empty. Add your details or some content first.');

  const placeholders = Array.from(new Set(html.match(/\{\{[^{}]+\}\}/g) || []));
  if (placeholders.length > 0) {
    problems.push(`Some text still has placeholders (${placeholders.slice(0, 3).join(', ')}) that will appear as-is in your emails.`);
  }
  const buttons = buttonsWithoutLinks(resolvedRows);
  if (buttons.length > 0) {
    problems.push(`The “${buttons[0].text}” button doesn’t link anywhere yet. Select it in the editor and add a link.`);
  }

  const results = checkCompatibility(html);
  results.filter(r => r.status === CompatibilityStatus.Poor && BLOCKING_CHECKS.has(r.id)).forEach(r => problems.push(r.message));
  const notes = results.filter(r => r.status !== CompatibilityStatus.Good && !BLOCKING_CHECKS.has(r.id) && !NOISE_CHECKS.has(r.id));
  return { problems, notes };
}
