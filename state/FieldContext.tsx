import React, { createContext, useContext } from 'react';
import { CreationMode } from '../types';
import { FIELDS, fieldLabel } from '../utils/fields';

export interface FieldOption {
  value: string;
  label: string;
  group: 'details' | 'columns';
}

export interface FieldContextValue {
  mode: CreationMode;
  /** Values the editor shows: your details, or the selected spreadsheet row. Null when there's nothing to show. */
  data: Record<string, string> | null;
  /** What a part of the signature can be filled from. */
  options: FieldOption[];
  /** Single mode only: edits one of your details. */
  setFieldValue?: (key: string, value: string) => void;
  labelFor: (key: string) => string;
}

export const defaultFieldOptions = (headers: string[] = []): FieldOption[] => [
  ...FIELDS.map(f => ({ value: f.key, label: f.label, group: 'details' as const })),
  ...headers.filter(h => !FIELDS.some(f => f.key === h)).map(h => ({ value: h, label: h, group: 'columns' as const })),
];

const FieldContext = createContext<FieldContextValue>({
  mode: 'single',
  data: null,
  options: defaultFieldOptions(),
  labelFor: fieldLabel,
});

export const FieldProvider = FieldContext.Provider;
export const useFieldContext = () => useContext(FieldContext);

/** Renders the options for a "fill from" select, grouped the way people think about them. */
export function FieldOptions({ options, mode }: { options: FieldOption[]; mode: CreationMode }) {
  const details = options.filter(o => o.group === 'details');
  const columns = options.filter(o => o.group === 'columns');
  return (
    <>
      <optgroup label={mode === 'single' ? 'Your details' : 'Signature fields'}>
        {details.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </optgroup>
      {columns.length > 0 && (
        <optgroup label="Spreadsheet columns">
          {columns.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </optgroup>
      )}
    </>
  );
}
