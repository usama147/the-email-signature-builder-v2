import React from 'react';
import { Dialog } from './ui/Dialog';
import { CheckIcon } from './ui/icons';
import { THEMES, ThemeId, useTheme } from '../utils/theme';

// A small picture of each theme, drawn with fixed colors so it looks right whichever theme is active.
const PREVIEW: Record<ThemeId, { background: string; panel: React.CSSProperties; bar: string }> = {
  'liquid-glass': {
    background: 'radial-gradient(at 20% 10%, #3B4F9B 0, transparent 60%), radial-gradient(at 90% 90%, #9B2D5E 0, transparent 55%), #0B0B12',
    panel: { background: 'rgba(30,30,32,0.72)', border: '1px solid rgba(255,255,255,0.15)', backdropFilter: 'blur(8px)' },
    bar: '#409CFF',
  },
  glassmorphism: {
    background: 'linear-gradient(135deg, #312E81 0%, #1E3A8A 50%, #075985 100%)',
    panel: { background: 'rgba(255,255,255,0.16)', border: '1px solid rgba(255,255,255,0.3)' },
    bar: '#FFFFFF',
  },
  neomorphism: {
    background: '#E0E5EC',
    panel: { background: '#E0E5EC', boxShadow: '3px 3px 6px #B8C1D1, -3px -3px 6px #FFFFFF' },
    bar: '#4F46E5',
  },
  default: {
    background: '#F1F5F9',
    panel: { background: '#FFFFFF', border: '1px solid #E2E8F0', boxShadow: '0 1px 2px rgba(0,0,0,0.08)' },
    bar: '#2563EB',
  },
};

/** Lets people pick one of the four themes. The change applies straight away. */
export function ThemeDialog({ onClose }: { onClose: () => void }) {
  const { theme, setTheme } = useTheme();
  return (
    <Dialog
      title="Appearance"
      description="Choose how the app looks. Your signature always shows on white, like it will in an email."
      onClose={onClose}
      size="md"
      footer={<button type="button" className="btn btn-primary" onClick={onClose}>Done</button>}
    >
      <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Theme">
        {THEMES.map(t => {
          const selected = t.id === theme;
          const preview = PREVIEW[t.id];
          return (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setTheme(t.id)}
              className="rounded-[14px] border-2 p-2 text-left transition-colors"
              style={{ borderColor: selected ? 'var(--primary)' : 'transparent', background: selected ? 'var(--surface-secondary)' : undefined }}
            >
              <span className="relative flex h-24 items-center justify-center overflow-hidden rounded-[10px]" style={{ background: preview.background }} aria-hidden="true">
                <span className="flex h-10 w-20 flex-col justify-center gap-1.5 rounded-lg px-2.5" style={preview.panel}>
                  <span className="block h-1.5 w-10 rounded-full" style={{ background: preview.bar }} />
                  <span className="block h-1.5 w-14 rounded-full" style={{ background: preview.bar, opacity: 0.35 }} />
                </span>
                {selected && (
                  <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full" style={{ background: 'var(--primary)', color: 'var(--primary-text)' }}>
                    <CheckIcon size={12} strokeWidth={3} />
                  </span>
                )}
              </span>
              <span className="mt-2 block px-1 text-[14px] font-semibold text-ink">{t.name}</span>
              <span className="block px-1 pb-1 text-[12px] text-ink-3">{t.description}</span>
            </button>
          );
        })}
      </div>
    </Dialog>
  );
}
