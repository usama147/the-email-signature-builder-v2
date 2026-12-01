/**
 * Copies a signature so it pastes as a formatted signature (not as code) into Gmail, Outlook or Apple Mail.
 * Uses the async clipboard with an HTML flavour where available, and falls back to selecting the rendered
 * signature and copying it the old way.
 */
export async function copyRichHtml(html: string, fallbackElement?: HTMLElement | null): Promise<boolean> {
  const plain = htmlToPlainText(html);
  try {
    if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([plain], { type: 'text/plain' }),
        }),
      ]);
      return true;
    }
  } catch {
    // Fall through to the selection-based copy below.
  }
  return copyBySelection(html, fallbackElement);
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    area.remove();
    return ok;
  }
}

function copyBySelection(html: string, element?: HTMLElement | null): boolean {
  let target = element || null;
  let temporary: HTMLElement | null = null;
  if (!target) {
    temporary = document.createElement('div');
    temporary.innerHTML = html;
    temporary.style.position = 'fixed';
    temporary.style.left = '-10000px';
    temporary.style.background = '#ffffff';
    document.body.appendChild(temporary);
    target = temporary;
  }
  const selection = window.getSelection();
  const range = document.createRange();
  range.selectNodeContents(target);
  selection?.removeAllRanges();
  selection?.addRange(range);
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  selection?.removeAllRanges();
  temporary?.remove();
  return ok;
}

function htmlToPlainText(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('style,script').forEach(node => node.remove());
  doc.querySelectorAll('br').forEach(br => br.replaceWith('\n'));
  doc.querySelectorAll('tr, div, p').forEach(node => node.append('\n'));
  return (doc.body.textContent || '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

export function downloadFile(contents: BlobPart, fileName: string, type: string): void {
  const blob = new Blob([contents], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function toFileSlug(value: string, fallback: string): string {
  const slug = value.toLowerCase().trim().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '');
  return slug || fallback;
}
