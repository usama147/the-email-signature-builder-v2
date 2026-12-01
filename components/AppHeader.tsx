import React from 'react';
import { Route } from '../utils/router';
import { useProject } from '../state/ProjectContext';
import { useTheme, ThemePreference } from '../utils/theme';
import { CheckIcon, MoonIcon, SignatureIcon, SunIcon, SystemIcon } from './ui/icons';

export interface Step {
  label: string;
  route: Route;
}

export const SINGLE_STEPS: Step[] = [
  { label: 'Your details', route: '/me/details' },
  { label: 'Design', route: '/me/design' },
  { label: 'Get signature', route: '/me/get' },
];

export const TEAM_STEPS: Step[] = [
  { label: 'Your team', route: '/team/data' },
  { label: 'Design', route: '/team/design' },
  { label: 'Check', route: '/team/check' },
  { label: 'Get signatures', route: '/team/get' },
];

const THEME_ORDER: ThemePreference[] = ['system', 'light', 'dark'];
const THEME_LABEL: Record<ThemePreference, string> = { system: 'Match my computer', light: 'Light', dark: 'Dark' };

function ThemeButton() {
  const { preference, choose } = useTheme();
  const next = THEME_ORDER[(THEME_ORDER.indexOf(preference) + 1) % THEME_ORDER.length];
  const Icon = preference === 'light' ? SunIcon : preference === 'dark' ? MoonIcon : SystemIcon;
  return (
    <button
      type="button"
      className="btn btn-quiet btn-icon"
      onClick={() => choose(next)}
      aria-label={`Theme: ${THEME_LABEL[preference]}. Switch to ${THEME_LABEL[next]}`}
      title={`Theme: ${THEME_LABEL[preference]}`}
    >
      <Icon />
    </button>
  );
}

interface AppHeaderProps {
  title?: string;
  steps?: Step[];
  current?: Route;
  right?: React.ReactNode;
}

/** The bar at the top of every screen: home link, what you're working on, where you are, and the next action. */
export function AppHeader({ title, steps, current, right }: AppHeaderProps) {
  const { saveStatus, project } = useProject();
  const currentIndex = steps ? steps.findIndex(s => s.route === current) : -1;

  return (
    <header className="sticky top-0 z-40 flex h-[57px] items-center gap-3 border-b border-line bg-surface px-3 sm:px-5">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <a href="#/" className="flex flex-none items-center gap-2.5 text-ink no-underline hover:text-ink" aria-label="Email Signature Builder, home">
          <span className="flex h-7 w-7 items-center justify-center rounded-[7px]" style={{ background: 'var(--ink-button)', color: 'var(--ink-button-text)' }}>
            <SignatureIcon size={18} strokeWidth={2} />
          </span>
          <span className="hidden text-[15px] font-semibold md:inline">Signature Builder</span>
        </a>
        {title && project && (
          <>
            <span aria-hidden="true" className="hidden h-5 w-px bg-line sm:block" />
            <span className="hidden min-w-0 truncate font-medium text-ink-2 sm:block">{title}</span>
            <span className="hidden flex-none items-center gap-1 text-[12px] lg:flex" role="status" aria-live="polite" style={{ color: saveStatus === 'not-saved' ? 'var(--danger)' : 'var(--text-color-light)' }}>
              {saveStatus === 'saved' && <><CheckIcon size={14} /> Saved</>}
              {saveStatus === 'saving' && 'Saving…'}
              {saveStatus === 'not-saved' && 'Couldn’t save in this browser'}
            </span>
          </>
        )}
      </div>

      {steps && (
        <nav aria-label="Steps" className="flex-none">
          <ol className="flex items-center gap-1">
            {steps.map((step, i) => {
              const isCurrent = i === currentIndex;
              const isDone = currentIndex > -1 && i < currentIndex;
              return (
                <li key={step.route} className="flex items-center gap-1">
                  {i > 0 && <span aria-hidden="true" className="hidden h-px w-4 bg-line-strong sm:block" />}
                  <a
                    href={`#${step.route}`}
                    aria-current={isCurrent ? 'step' : undefined}
                    className={`flex h-8 items-center gap-2 rounded-full pl-1 pr-1 text-[13px] font-medium no-underline transition-colors sm:pr-3 ${isCurrent ? 'text-ink' : 'text-ink-2 hover:bg-muted hover:text-ink'}`}
                  >
                    <span
                      className="flex h-[22px] w-[22px] flex-none items-center justify-center rounded-full text-[12px] font-semibold"
                      style={
                        isCurrent
                          ? { background: 'var(--ink-button)', color: 'var(--ink-button-text)' }
                          : isDone
                            ? { background: 'var(--success-surface)', color: 'var(--success)' }
                            : { background: 'var(--surface-inset)', color: 'var(--text-color-secondary)' }
                      }
                    >
                      {isDone ? <CheckIcon size={13} strokeWidth={2.5} /> : i + 1}
                    </span>
                    <span className={isCurrent ? 'hidden font-semibold sm:inline' : 'hidden xl:inline'}>{step.label}</span>
                    {!isCurrent && <span className="sr-only xl:hidden">{step.label}</span>}
                    {isDone && <span className="sr-only"> (done)</span>}
                  </a>
                </li>
              );
            })}
          </ol>
        </nav>
      )}

      <div className="flex flex-none items-center justify-end gap-1 sm:min-w-0 sm:flex-1">
        {right}
        <ThemeButton />
      </div>
    </header>
  );
}
