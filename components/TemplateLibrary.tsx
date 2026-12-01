import React, { useRef } from 'react';
import { SignatureTemplate, CustomFont } from '../types';
import { Dialog } from './ui/Dialog';
import { DownloadIcon, TrashIcon, UploadIcon } from './ui/icons';
import { TemplatePreview } from './TemplatePreview';
import { PRESETS } from '../presets';
import { downloadFile, toFileSlug } from '../utils/clipboard';
import { useToast } from './ui/Toast';

interface TemplateLibraryProps {
  userTemplates: SignatureTemplate[];
  previewData?: Record<string, string> | null;
  customFonts?: CustomFont[];
  onLoad: (template: SignatureTemplate) => void;
  onDelete: (templateId: string) => void;
  onImport: (templates: SignatureTemplate[]) => void;
  onClose: () => void;
}

function TemplateCard({ template, name, description, data, customFonts, onLoad, actions }: {
  template: SignatureTemplate; name: string; description?: string; data?: Record<string, string> | null; customFonts?: CustomFont[];
  onLoad: () => void; actions?: React.ReactNode;
}) {
  return (
    <div className="card flex flex-col overflow-hidden">
      <div className="paper !rounded-none !shadow-none border-b border-line px-4 py-4">
        <TemplatePreview template={template} data={data} customFonts={customFonts} height={130} />
      </div>
      <div className="flex items-center justify-between gap-2 px-4 py-3">
        <div className="min-w-0">
          <h4 className="truncate text-[14px] font-semibold text-ink">{name}</h4>
          {description && <p className="truncate text-[12px] text-ink-3">{description}</p>}
        </div>
        <div className="flex flex-none items-center gap-1">
          {actions}
          <button type="button" className="btn btn-sm" onClick={onLoad} aria-label={`Use ${name}`}>Use</button>
        </div>
      </div>
    </div>
  );
}

/** Built-in designs and your saved ones. Using one replaces the current design (undo brings it back). */
export function TemplateLibrary({ userTemplates, previewData, customFonts, onLoad, onDelete, onImport, onClose }: TemplateLibraryProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const builtIns = React.useMemo(() => PRESETS.map(p => ({ info: p, template: p.build() })), []);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
      try {
        const parsed = JSON.parse(e.target?.result as string);
        onImport(Array.isArray(parsed) ? parsed : [parsed]);
      } catch {
        toast({ message: 'That file couldn’t be read. Choose a template file saved from this app (.json).', tone: 'error' });
      } finally {
        event.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  return (
    <Dialog
      title="Templates"
      description="Using a template replaces your current design. You can undo it with ⌘Z."
      onClose={onClose}
      size="xl"
    >
      <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".json,application/json" className="hidden" aria-hidden="true" tabIndex={-1} />
      <section aria-labelledby="builtin-h">
        <h3 id="builtin-h" className="section-label mb-3">Built-in</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {builtIns.map(({ info, template }) => (
            <TemplateCard key={info.id} template={template} name={info.name} description={info.description} data={previewData} customFonts={customFonts} onLoad={() => onLoad(info.build())} />
          ))}
        </div>
      </section>

      <section aria-labelledby="saved-h" className="mt-8 border-t border-line pt-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 id="saved-h" className="section-label">Saved in this browser</h3>
          <div className="flex items-center gap-2">
            <button type="button" className="btn btn-sm" onClick={() => fileInputRef.current?.click()}>
              <UploadIcon /> Import
            </button>
            {userTemplates.length > 0 && (
              <button type="button" className="btn btn-sm" onClick={() => downloadFile(JSON.stringify(userTemplates, null, 2), 'email-signature-templates.json', 'application/json')}>
                <DownloadIcon /> Export all
              </button>
            )}
          </div>
        </div>
        {userTemplates.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {userTemplates.map(template => (
              <TemplateCard
                key={template.id}
                template={template}
                name={template.name}
                data={previewData}
                customFonts={customFonts}
                onLoad={() => onLoad(template)}
                actions={
                  <>
                    <button type="button" className="btn btn-quiet btn-icon btn-sm" aria-label={`Download ${template.name}`} title="Download" onClick={() => downloadFile(JSON.stringify(template, null, 2), `${toFileSlug(template.name, 'template')}.json`, 'application/json')}>
                      <DownloadIcon />
                    </button>
                    <button type="button" className="btn btn-quiet btn-icon btn-sm btn-danger" aria-label={`Delete ${template.name}`} title="Delete" onClick={() => onDelete(template.id)}>
                      <TrashIcon />
                    </button>
                  </>
                }
              />
            ))}
          </div>
        ) : (
          <p className="notice notice-info">Nothing saved yet. Use “Save as template” in the editor to keep a design for later. Saved templates stay in this browser only, so export them to move them to another computer.</p>
        )}
      </section>
    </Dialog>
  );
}
