import React, { useMemo } from 'react';
import { CustomFont, SignatureTemplate } from '../types';
import { PRESETS } from '../presets';
import { TemplatePreview } from './TemplatePreview';
import { CheckIcon } from './ui/icons';

interface TemplateGalleryProps {
  selectedId: string;
  onSelect: (id: string) => void;
  data: Record<string, string> | null;
  savedTemplates: SignatureTemplate[];
  customFonts: CustomFont[];
}

export interface GalleryEntry {
  id: string;
  name: string;
  description: string;
  template: SignatureTemplate;
}

export function useGalleryEntries(savedTemplates: SignatureTemplate[]): GalleryEntry[] {
  return useMemo(
    () => [
      ...PRESETS.map(p => ({ id: p.id, name: p.name, description: p.description, template: p.build() })),
      ...savedTemplates.map(t => ({ id: t.id, name: t.name, description: 'Saved in this browser', template: t })),
    ],
    [savedTemplates]
  );
}

/** Template cards that show the real signature, filled in with the person's details. */
export function TemplateGallery({ selectedId, onSelect, data, savedTemplates, customFonts }: TemplateGalleryProps) {
  const entries = useGalleryEntries(savedTemplates);
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2" role="group" aria-label="Designs">
      {entries.map(entry => {
        const selected = entry.id === selectedId;
        return (
          <button
            key={entry.id}
            type="button"
            aria-pressed={selected}
            onClick={() => onSelect(entry.id)}
            className="flex flex-col overflow-hidden rounded-card border bg-surface text-left transition-[border-color,box-shadow] duration-150 hover:border-line-strong"
            style={selected ? { borderColor: 'var(--primary)', boxShadow: '0 0 0 1px var(--primary)' } : { borderColor: 'var(--border-color)' }}
          >
            <span className="block border-b border-line bg-[#FFFFFF] px-5 py-5">
              <TemplatePreview template={entry.template} data={data} customFonts={customFonts} height={150} />
            </span>
            <span className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="min-w-0">
                <span className="block truncate text-[14px] font-semibold text-ink">{entry.name}</span>
                <span className="block truncate text-[12px] text-ink-3">{entry.description}</span>
              </span>
              <span
                aria-hidden="true"
                className="flex h-[22px] w-[22px] flex-none items-center justify-center rounded-full"
                style={selected ? { background: 'var(--primary)', color: 'var(--primary-text)' } : { background: 'var(--surface-inset)', color: 'transparent' }}
              >
                <CheckIcon size={14} strokeWidth={2.5} />
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
