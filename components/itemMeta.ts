import React from 'react';
import { ComponentType, SelectableItem } from '../types';
import {
  ButtonIcon, ColumnsIcon, ContactIcon, DividerIcon, GroupIcon, ImageIcon, ShareIcon, SpaceIcon, TypeIcon,
} from './ui/icons';

type IconComponent = (props: { className?: string; size?: number }) => React.ReactElement;

export interface TypeMeta {
  label: string;
  hint: string;
  icon: IconComponent;
}

// Plain-language names for each kind of part, shared by the Add panel, Layers, the canvas and the settings panel.
export const TYPE_META: Record<string, TypeMeta> = {
  [ComponentType.Text]: { label: 'Text', hint: 'Your name, title, any words', icon: TypeIcon },
  [ComponentType.Image]: { label: 'Image', hint: 'A photo or logo', icon: ImageIcon },
  [ComponentType.Button]: { label: 'Button', hint: 'Like “Book a call”', icon: ButtonIcon },
  [ComponentType.Socials]: { label: 'Social icons', hint: 'LinkedIn, Instagram and more', icon: ShareIcon },
  [ComponentType.Icons]: { label: 'Contact details', hint: 'Phone, email, website', icon: ContactIcon },
  [ComponentType.Row]: { label: 'Columns', hint: 'Put things side by side', icon: ColumnsIcon },
  [ComponentType.Container]: { label: 'Group', hint: 'Keep things together, with a background', icon: GroupIcon },
  [ComponentType.Divider]: { label: 'Line', hint: 'A thin divider', icon: DividerIcon },
  [ComponentType.Spacer]: { label: 'Space', hint: 'An empty gap', icon: SpaceIcon },
  cell: { label: 'Column', hint: '', icon: ColumnsIcon },
};

export const ADD_GROUPS: { title: string; types: ComponentType[] }[] = [
  { title: 'Content', types: [ComponentType.Text, ComponentType.Image, ComponentType.Button] },
  { title: 'Links', types: [ComponentType.Socials, ComponentType.Icons] },
  { title: 'Layout', types: [ComponentType.Row, ComponentType.Container, ComponentType.Divider, ComponentType.Spacer] },
];

// Names the old version gave every new part. They say nothing, so a better name is worked out instead.
const GENERIC_NAMES = new Set(['Text Block', 'Text', 'Row', 'Container', 'Image', 'Spacer', 'Space', 'Divider', 'Line', 'Button', 'Social Icons', 'Social icons', 'Contact Icons', 'Contact details', 'Columns', 'Group', 'Cell', 'Component']);

const stripHtml = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

export function typeLabel(item: SelectableItem): string {
  return TYPE_META[item.type]?.label ?? 'Item';
}

/** What to call a part in the editor: its own name, the field it shows, or the start of its text. */
export function itemName(item: SelectableItem, labelFor: (key: string) => string): string {
  if (item.displayName && !GENERIC_NAMES.has(item.displayName)) return item.displayName;
  switch (item.type) {
    case ComponentType.Text: {
      if (item.contentMapping) return labelFor(item.contentMapping);
      const text = stripHtml(item.content || '');
      if (text) return text.length > 28 ? `${text.slice(0, 27)}…` : text;
      return 'Text';
    }
    case ComponentType.Image:
      return item.srcMapping ? labelFor(item.srcMapping) : 'Image';
    case ComponentType.Button:
      return item.textMapping ? labelFor(item.textMapping) : item.text || 'Button';
    default:
      return item.displayName || typeLabel(item);
  }
}
