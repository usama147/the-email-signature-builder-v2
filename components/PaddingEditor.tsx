import React, { useId } from 'react';

interface PaddingValues {
    paddingTop?: number;
    paddingRight?: number;
    paddingBottom?: number;
    paddingLeft?: number;
}

interface PaddingEditorProps {
    value: PaddingValues;
    onChange: (newValue: PaddingValues) => void;
}

const SIDES: { key: keyof PaddingValues; label: string }[] = [
    { key: 'paddingTop', label: 'Top' },
    { key: 'paddingRight', label: 'Right' },
    { key: 'paddingBottom', label: 'Bottom' },
    { key: 'paddingLeft', label: 'Left' },
];

/** Extra space around a part, in pixels. A blank side means no extra space. */
export function PaddingEditor({ value, onChange }: PaddingEditorProps) {
    const id = useId();
    const handleChange = (field: keyof PaddingValues, val: string) => {
        const numValue = val === '' ? undefined : Math.max(0, parseInt(val, 10) || 0);
        onChange({ ...value, [field]: numValue });
    };

    return (
        <div>
            <div className="grid grid-cols-4 gap-2">
                {SIDES.map(side => (
                    <div key={side.key}>
                        <label htmlFor={`${id}-${side.key}`} className="field-label !text-[12px]">{side.label}</label>
                        <input
                            id={`${id}-${side.key}`}
                            type="number"
                            min="0"
                            className="input-field"
                            value={value[side.key] ?? ''}
                            onChange={e => handleChange(side.key, e.target.value)}
                            placeholder="0"
                        />
                    </div>
                ))}
            </div>
            <p className="field-help">In pixels. Blank or 0 means no extra space.</p>
        </div>
    );
}
