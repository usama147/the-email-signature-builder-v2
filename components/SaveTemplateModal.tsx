import React, { useId, useState } from 'react';
import { Dialog } from './ui/Dialog';

interface SaveTemplateModalProps {
  onSave: (name: string) => void;
  onClose: () => void;
}

export function SaveTemplateModal({ onSave, onClose }: SaveTemplateModalProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const id = useId();

  const save = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!name.trim()) {
      setError('Give the template a name so you can find it later.');
      return;
    }
    onSave(name.trim());
  };

  return (
    <Dialog
      title="Save as template"
      description="Saves this design in this browser so you can use it again."
      onClose={onClose}
      size="sm"
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" form={`${id}-form`} className="btn btn-primary">Save template</button>
        </>
      }
    >
      <form id={`${id}-form`} onSubmit={save} noValidate>
        <label htmlFor={id} className="field-label">Template name</label>
        <input
          id={id}
          type="text"
          value={name}
          onChange={e => {
            setName(e.target.value);
            if (error) setError('');
          }}
          className="input-field"
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          data-autofocus
        />
        {error && <p id={`${id}-error`} className="field-help" style={{ color: 'var(--danger)' }}>{error}</p>}
      </form>
    </Dialog>
  );
}
