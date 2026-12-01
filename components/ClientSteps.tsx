import React, { useState } from 'react';
import { PhoneDeviceIcon } from './ui/icons';

const CLIENTS: { key: string; label: string; steps: string[] }[] = [
  {
    key: 'gmail',
    label: 'Gmail',
    steps: [
      'Click Copy signature on this page.',
      'In Gmail, click the gear icon, then See all settings.',
      'On the General tab, scroll down to Signature and click Create new. Give it a name.',
      'Click in the signature box and paste.',
      'Under Signature defaults, choose it for new emails and replies, then click Save Changes at the bottom of the page.',
    ],
  },
  {
    key: 'outlook',
    label: 'Outlook',
    steps: [
      'Click Copy signature on this page.',
      'In Outlook, open Settings (the gear icon), then Accounts, then Signatures.',
      'Click New signature, give it a name, and paste into the box.',
      'Choose it for new messages and for replies, then click Save.',
    ],
  },
  {
    key: 'apple',
    label: 'Apple Mail',
    steps: [
      'Click Copy signature on this page.',
      'In Mail, choose Mail › Settings, then open the Signatures tab.',
      'Select your account, click the + button and paste over the sample text.',
      'Untick “Always match my default message font” so your fonts and colors stay as designed.',
    ],
  },
  {
    key: 'other',
    label: 'Other',
    steps: [
      'Click Copy signature on this page.',
      'Find the Signature setting in your email app. It’s usually under Settings or Preferences.',
      'Paste into the signature box and save.',
      'If the app only accepts code, come back and use Copy HTML code instead.',
    ],
  },
];

/** Step-by-step instructions for putting the signature into each email app. */
export function ClientSteps({ copyLabel = 'Copy signature' }: { copyLabel?: string }) {
  const [tab, setTab] = useState('gmail');
  const client = CLIENTS.find(c => c.key === tab)!;
  return (
    <section aria-labelledby="client-h" className="card flex flex-col gap-4 p-5">
      <h2 id="client-h" className="text-[17px] font-semibold text-ink">Add it to your email</h2>
      <div className="seg flex" role="tablist" aria-label="Email app">
        {CLIENTS.map(c => (
          <button key={c.key} type="button" role="tab" id={`tab-${c.key}`} aria-controls="client-steps" aria-selected={c.key === tab} className="seg-btn flex-1 !px-2" onClick={() => setTab(c.key)}>
            {c.label}
          </button>
        ))}
      </div>
      <ol id="client-steps" role="tabpanel" aria-labelledby={`tab-${tab}`} className="flex flex-col gap-3.5">
        {client.steps.map((step, i) => (
          <li key={i} className="flex items-start gap-3">
            <span aria-hidden="true" className="flex h-6 w-6 flex-none items-center justify-center rounded-full text-[12px] font-semibold" style={{ background: 'var(--ink-button)', color: 'var(--ink-button-text)' }}>{i + 1}</span>
            <span className="pt-0.5 text-[14px] leading-relaxed text-ink-2">{step.replace('Copy signature', copyLabel)}</span>
          </li>
        ))}
      </ol>
      <div className="flex gap-2.5 rounded-[10px] bg-subtle p-3 text-[13px] text-ink-2">
        <PhoneDeviceIcon size={16} className="mt-0.5 flex-none" />
        <span>On a phone? Set it up on a computer first. Most phone email apps can’t paste a formatted signature.</span>
      </div>
    </section>
  );
}
