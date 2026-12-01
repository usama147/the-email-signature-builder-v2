import React, { useId } from 'react';
import { CreationMode } from '../types';
import { FieldOptions, useFieldContext } from '../state/FieldContext';
import { fieldDef } from '../utils/fields';

interface DataMapperProps {
  label: string;
  value: string;
  mapping?: string;
  /** Kept for older call sites; the options now come from FieldContext. */
  headers?: string[];
  onValueChange: (value: string) => void;
  onMappingChange: (mapping?: string) => void;
  placeholder?: string;
  isLink?: boolean;
  formatAsTel?: boolean;
  onFormatAsTelChange?: (value: boolean) => void;
  mode?: CreationMode;
}

/**
 * One setting that can either be typed in, or filled from a field: your details in single mode,
 * or a spreadsheet column in bulk mode.
 */
export function DataMapper({
  label,
  value,
  mapping,
  onValueChange,
  onMappingChange,
  placeholder,
  isLink = false,
  formatAsTel = false,
  onFormatAsTelChange,
}: DataMapperProps) {
  const { mode, options, data, setFieldValue, labelFor } = useFieldContext();
  const inputId = useId();
  const fillId = useId();
  const telId = useId();

  // Only worth asking once there's a link to format.
  const telToggle = isLink && onFormatAsTelChange && (mapping || value.trim()) && (
    <label htmlFor={telId} className="mt-2 flex items-center gap-2 text-[13px] text-ink-2">
      <input id={telId} type="checkbox" checked={formatAsTel} onChange={e => onFormatAsTelChange(e.target.checked)} className="h-4 w-4 accent-[var(--primary)]" />
      It’s a phone number (opens the phone app)
    </label>
  );

  if (mapping) {
    if (mode === 'single' && setFieldValue) {
      return (
        <div>
          <label htmlFor={inputId} className="field-label">{label}</label>
          <input
            id={inputId}
            className="input-field"
            value={data?.[mapping] ?? ''}
            onChange={e => setFieldValue(mapping, e.target.value)}
            placeholder={fieldDef(mapping)?.placeholder}
          />
          <p className="field-help">
            From your details ({labelFor(mapping)}), so it changes there too.{' '}
            <button
              type="button"
              className="underline underline-offset-2 text-ink-2 hover:text-ink"
              onClick={() => {
                onValueChange(data?.[mapping] ?? '');
                onMappingChange(undefined);
              }}
            >
              Type something else instead
            </button>
          </p>
          {telToggle}
        </div>
      );
    }
    const current = data?.[mapping];
    return (
      <div>
        <label htmlFor={inputId} className="field-label">{label}</label>
        <select id={inputId} className="select-field" value={mapping} onChange={e => onMappingChange(e.target.value || undefined)}>
          <option value="">Type it in instead</option>
          <FieldOptions options={options.some(o => o.value === mapping) ? options : [...options, { value: mapping, label: mapping, group: 'columns' }]} mode={mode} />
        </select>
        <p className="field-help">
          {data
            ? current && current.trim()
              ? <>For this person: <span className="text-ink-2">{current}</span></>
              : 'Empty for this person, so it’s left out of their signature.'
            : `Filled in from “${labelFor(mapping)}” for each person.`}
        </p>
        {telToggle}
      </div>
    );
  }

  return (
    <div>
      <label htmlFor={inputId} className="field-label">{label}</label>
      <input id={inputId} type="text" className="input-field" value={value} onChange={e => onValueChange(e.target.value)} placeholder={placeholder} />
      <div className="mt-2 flex items-center gap-2">
        <label htmlFor={fillId} className="text-[12px] text-ink-3 whitespace-nowrap">{mode === 'single' ? 'Or use your' : 'Or fill from'}</label>
        <select id={fillId} className="select-field !min-h-[32px] !py-1 text-[13px]" value="" onChange={e => onMappingChange(e.target.value || undefined)}>
          <option value="">{mode === 'single' ? 'Choose a detail…' : 'Choose a field…'}</option>
          <FieldOptions options={options} mode={mode} />
        </select>
      </div>
      {telToggle}
    </div>
  );
}
