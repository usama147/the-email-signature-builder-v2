import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { BuilderState, CreationMode, CsvData, CustomFont, FieldMatch, SignatureTemplate } from '../types';
import { buildDetailsData, buildRowData, collectMappingKeys } from '../utils/fields';

// One signature project at a time, saved in this browser as you work.
export interface ProjectData {
  version: 1;
  mode: CreationMode;
  details: Record<string, string>;
  templateId: string | null;
  /** True once the design has been changed by hand since a template was applied. */
  editedSinceTemplate: boolean;
  csv: CsvData | null;
  batchName: string;
  fieldMatch: FieldMatch;
  previewRow: number;
  updatedAt: number;
}

const PROJECT_KEY = 'esb-project';
const HISTORY_LIMIT = 100;

const emptyBuilder = (): BuilderState => ({ rows: [], maxWidth: 520, tableProperties: { border: 0, cellSpacing: 0 } });

const newProject = (mode: CreationMode): ProjectData => ({
  version: 1,
  mode,
  details: {},
  templateId: null,
  editedSinceTemplate: false,
  csv: null,
  batchName: '',
  fieldMatch: {},
  previewRow: 0,
  updatedAt: Date.now(),
});

interface History {
  past: BuilderState[];
  present: BuilderState;
  future: BuilderState[];
}

type HistoryAction =
  | { type: 'set'; updater: React.SetStateAction<BuilderState>; record: boolean }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'reset'; state: BuilderState };

function historyReducer(history: History, action: HistoryAction): History {
  switch (action.type) {
    case 'set': {
      const next = typeof action.updater === 'function' ? action.updater(history.present) : action.updater;
      if (next === history.present) return history;
      if (!action.record) return { ...history, present: next };
      return { past: [...history.past, history.present].slice(-HISTORY_LIMIT), present: next, future: [] };
    }
    case 'undo': {
      if (history.past.length === 0) return history;
      const previous = history.past[history.past.length - 1];
      return { past: history.past.slice(0, -1), present: previous, future: [history.present, ...history.future] };
    }
    case 'redo': {
      if (history.future.length === 0) return history;
      const [next, ...rest] = history.future;
      return { past: [...history.past, history.present], present: next, future: rest };
    }
    case 'reset':
      return { past: [], present: action.state, future: [] };
  }
}

function readSaved(): { project: ProjectData; builder: BuilderState } | null {
  try {
    const raw = localStorage.getItem(PROJECT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.version !== 1 || !parsed.builder || !Array.isArray(parsed.builder.rows)) return null;
    const { builder, ...project } = parsed;
    return { project: { ...newProject(project.mode === 'bulk' ? 'bulk' : 'single'), ...project }, builder };
  } catch {
    return null;
  }
}

function readList<T>(key: string): T[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeList(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked: the list still works for this visit.
  }
}

export type SaveStatus = 'saved' | 'saving' | 'not-saved';

interface ProjectContextValue {
  project: ProjectData | null;
  builder: BuilderState;
  saveStatus: SaveStatus;
  startProject: (mode: CreationMode) => void;
  clearProject: () => void;
  updateProject: (changes: Partial<ProjectData> | ((current: ProjectData) => Partial<ProjectData>)) => void;
  setBuilder: (updater: React.SetStateAction<BuilderState>, options?: { record?: boolean }) => void;
  applyTemplate: (template: SignatureTemplate | null) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  /** Every field the design reads from. */
  mappingKeys: string[];
  /** Field values for what the editor shows now: your details, or the chosen spreadsheet row. */
  previewData: Record<string, string> | null;
  rowData: (index: number) => Record<string, string>;
  savedColors: string[];
  setSavedColors: (updater: React.SetStateAction<string[]>) => void;
  customFonts: CustomFont[];
  setCustomFonts: (updater: React.SetStateAction<CustomFont[]>) => void;
  savedTemplates: SignatureTemplate[];
  setSavedTemplates: (updater: React.SetStateAction<SignatureTemplate[]>) => void;
}

const ProjectContext = createContext<ProjectContextValue | null>(null);

export function ProjectProvider({ children }: { children: React.ReactNode }) {
  const initial = useMemo(readSaved, []);
  const [project, setProject] = useState<ProjectData | null>(initial?.project ?? null);
  const [history, dispatch] = useReducer(historyReducer, { past: [], present: initial?.builder ?? emptyBuilder(), future: [] });
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');

  const [savedColors, setSavedColorsState] = useState<string[]>(() => readList('savedColors'));
  const [customFonts, setCustomFontsState] = useState<CustomFont[]>(() => readList('customFonts'));
  const [savedTemplates, setSavedTemplatesState] = useState<SignatureTemplate[]>(() => readList('savedTemplates'));

  const setSavedColors = useCallback((updater: React.SetStateAction<string[]>) => {
    setSavedColorsState(current => {
      const next = typeof updater === 'function' ? updater(current) : updater;
      writeList('savedColors', next);
      return next;
    });
  }, []);
  const setCustomFonts = useCallback((updater: React.SetStateAction<CustomFont[]>) => {
    setCustomFontsState(current => {
      const next = typeof updater === 'function' ? updater(current) : updater;
      writeList('customFonts', next);
      return next;
    });
  }, []);
  const setSavedTemplates = useCallback((updater: React.SetStateAction<SignatureTemplate[]>) => {
    setSavedTemplatesState(current => {
      const next = typeof updater === 'function' ? updater(current) : updater;
      writeList('savedTemplates', next);
      return next;
    });
  }, []);

  // Autosave shortly after each change.
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    if (!project) {
      try {
        localStorage.removeItem(PROJECT_KEY);
      } catch {
        // Nothing to clear.
      }
      return;
    }
    setSaveStatus('saving');
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(PROJECT_KEY, JSON.stringify({ ...project, builder: history.present }));
        setSaveStatus('saved');
      } catch {
        setSaveStatus('not-saved');
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [project, history.present]);

  const startProject = useCallback((mode: CreationMode) => {
    setProject(newProject(mode));
    dispatch({ type: 'reset', state: emptyBuilder() });
  }, []);

  const clearProject = useCallback(() => {
    setProject(null);
    dispatch({ type: 'reset', state: emptyBuilder() });
  }, []);

  const updateProject = useCallback((changes: Partial<ProjectData> | ((current: ProjectData) => Partial<ProjectData>)) => {
    setProject(current => {
      if (!current) return current;
      const partial = typeof changes === 'function' ? changes(current) : changes;
      return { ...current, ...partial, updatedAt: Date.now() };
    });
  }, []);

  const setBuilder = useCallback((updater: React.SetStateAction<BuilderState>, options: { record?: boolean } = {}) => {
    const record = options.record ?? true;
    dispatch({ type: 'set', updater, record });
    if (record) {
      setProject(current => (current && !current.editedSinceTemplate ? { ...current, editedSinceTemplate: true, updatedAt: Date.now() } : current));
    }
  }, []);

  const applyTemplate = useCallback((template: SignatureTemplate | null) => {
    const state: BuilderState = template
      ? { rows: JSON.parse(JSON.stringify(template.rows)), maxWidth: template.maxWidth, tableProperties: { ...template.tableProperties } }
      : emptyBuilder();
    dispatch({ type: 'set', updater: state, record: true });
    setProject(current => (current ? { ...current, templateId: template?.id ?? 'blank', editedSinceTemplate: false, updatedAt: Date.now() } : current));
  }, []);

  const undo = useCallback(() => dispatch({ type: 'undo' }), []);
  const redo = useCallback(() => dispatch({ type: 'redo' }), []);

  const mappingKeys = useMemo(() => collectMappingKeys(history.present.rows), [history.present.rows]);

  const rowData = useCallback(
    (index: number) => {
      if (!project?.csv) return {};
      const row = project.csv.rows[index] || {};
      return buildRowData(row, mappingKeys, project.csv.headers, project.fieldMatch);
    },
    [project?.csv, project?.fieldMatch, mappingKeys]
  );

  const previewData = useMemo(() => {
    if (!project) return null;
    if (project.mode === 'single') return buildDetailsData(project.details, mappingKeys);
    if (!project.csv || project.csv.rows.length === 0) return null;
    return rowData(Math.min(project.previewRow, project.csv.rows.length - 1));
  }, [project, mappingKeys, rowData]);

  const value: ProjectContextValue = {
    project,
    builder: history.present,
    saveStatus,
    startProject,
    clearProject,
    updateProject,
    setBuilder,
    applyTemplate,
    undo,
    redo,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    mappingKeys,
    previewData,
    rowData,
    savedColors,
    setSavedColors,
    customFonts,
    setCustomFonts,
    savedTemplates,
    setSavedTemplates,
  };

  return <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>;
}

export function useProject(): ProjectContextValue {
  const value = useContext(ProjectContext);
  if (!value) throw new Error('useProject must be used inside ProjectProvider');
  return value;
}

/** A name for the project, for the header and file names. */
export function projectTitle(project: ProjectData | null): string {
  if (!project) return '';
  if (project.mode === 'single') {
    const first = (project.details.Name || '').trim().split(/\s+/)[0];
    return first ? `${first}’s signature` : 'Your signature';
  }
  return project.batchName.trim() || project.csv?.fileName.replace(/\.csv$/i, '') || 'Team signatures';
}
