import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CustomFont, SignatureTemplate } from '../types';
import { generateSignatureHtml, resolveMappings } from '../utils/htmlGenerator';
import { collectMappingKeys } from '../utils/fields';

interface TemplatePreviewProps {
  template: Pick<SignatureTemplate, 'rows' | 'maxWidth' | 'tableProperties'>;
  data?: Record<string, string> | null;
  customFonts?: CustomFont[];
  /** Height of the preview window in px; the signature is scaled down to fit its width. */
  height?: number;
}

/** A real, scaled-down rendering of a design, as it would appear in an email. */
export function TemplatePreview({ template, data, customFonts = [], height = 180 }: TemplatePreviewProps) {
  const html = useMemo(() => {
    const keys = collectMappingKeys(template.rows);
    const values: Record<string, string> = {};
    keys.forEach(k => (values[k] = data?.[k] ?? ''));
    const rows = resolveMappings(template.rows, values, { pruneEmpty: true });
    return generateSignatureHtml(rows, template.maxWidth, template.tableProperties, customFonts);
  }, [template, data, customFonts]);
  return <HtmlPreview html={html} width={template.maxWidth || 520} height={height} />;
}

/** Signature HTML scaled down to fit the width it's given. */
export function HtmlPreview({ html, width, height }: { html: string; width: number; height?: number }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [boxWidth, setBoxWidth] = useState(0);
  const [innerHeight, setInnerHeight] = useState(0);

  useEffect(() => {
    const box = boxRef.current;
    const inner = innerRef.current;
    if (!box || !inner) return;
    const observer = new ResizeObserver(() => {
      setBoxWidth(box.clientWidth);
      setInnerHeight(inner.offsetHeight);
    });
    observer.observe(box);
    observer.observe(inner);
    return () => observer.disconnect();
  }, []);

  const scale = boxWidth > 0 ? Math.min(1, boxWidth / width) : 0.5;

  return (
    <div ref={boxRef} className="relative w-full overflow-hidden" style={{ height: height ?? Math.ceil(innerHeight * scale) }} aria-hidden="true">
      <div
        ref={innerRef}
        style={{ width, transform: `scale(${scale})`, transformOrigin: 'top left', pointerEvents: 'none' }}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}
