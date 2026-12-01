import React from 'react';

interface DataTableProps {
  headers: string[];
  rows: Record<string, string>[];
  /** Row to highlight, e.g. the person being previewed. */
  currentRow?: number;
  maxRows?: number;
  caption: string;
  onRowSelect?: (index: number) => void;
}

/** The spreadsheet as a table, with empty cells marked so gaps are easy to spot. */
export function DataTable({ headers, rows, currentRow, maxRows, caption, onRowSelect }: DataTableProps) {
  const shown = maxRows ? rows.slice(0, maxRows) : rows;
  return (
    <div className="max-h-[380px] overflow-auto">
      <table className="w-full border-collapse text-[13px]">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {onRowSelect && <th scope="col" className="sticky top-0 bg-subtle px-3 py-2 text-left"><span className="sr-only">Preview</span></th>}
            {headers.map(h => (
              <th key={h} scope="col" className="sticky top-0 whitespace-nowrap border-b border-line bg-subtle px-3 py-2 text-left text-[12px] font-semibold text-ink-2">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {shown.map((row, i) => {
            const isCurrent = i === currentRow;
            return (
              <tr key={i} style={isCurrent ? { background: 'var(--primary-soft)' } : undefined}>
                {onRowSelect && (
                  <td className="border-b border-line px-2 py-1.5">
                    <button type="button" className="btn btn-sm btn-quiet !h-7 !px-2 text-[12px]" aria-pressed={isCurrent} onClick={() => onRowSelect(i)}>
                      {isCurrent ? 'Showing' : 'Show'}
                    </button>
                  </td>
                )}
                {headers.map(h => {
                  const value = row[h];
                  return (
                    <td key={h} className="max-w-[220px] truncate whitespace-nowrap border-b border-line px-3 py-2 text-ink" title={value || undefined}>
                      {value && value.trim() ? (
                        value
                      ) : (
                        <span className="inline-block rounded-full px-2 text-[12px] font-medium" style={{ background: 'var(--warning-chip)', color: 'var(--warning-text)' }}>Empty</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
      {maxRows && rows.length > maxRows && (
        <p className="border-t border-line px-3 py-2 text-[12px] text-ink-3">Showing the first {maxRows} of {rows.length} people.</p>
      )}
    </div>
  );
}

export function countEmptyCells(headers: string[], rows: Record<string, string>[]): number {
  let count = 0;
  rows.forEach(row => headers.forEach(h => {
    if (!row[h] || !row[h].trim()) count++;
  }));
  return count;
}
