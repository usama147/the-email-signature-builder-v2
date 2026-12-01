import { v4 as uuidv4 } from 'uuid';
import {
  BorderProperties,
  ButtonItem,
  Cell,
  ComponentType,
  ContainerItem,
  DividerItem,
  IconLink,
  IconsItem,
  ImageItem,
  RowItem,
  SignatureItem,
  SignatureTemplate,
  SocialLink,
  SocialsItem,
  SpacerItem,
  TextItem,
} from './types';

// Built-in designs. Their text, links and photo are filled from the person's details (single mode)
// or from spreadsheet columns (bulk mode) through the field keys in utils/fields.ts.

const BRAND = '#0F766E';
const INK = '#111827';
const SOFT = '#4B5563';
const BODY = '#374151';

const noBorders = (): BorderProperties => ({
  borderTop: 0, borderRight: 0, borderBottom: 0, borderLeft: 0, borderColor: '#D5DBE1', borderRadius: 0,
});

const pad = (top = 0, right = 0, bottom = 0, left = 0) => ({
  paddingTop: top, paddingRight: right, paddingBottom: bottom, paddingLeft: left,
});

interface CellOptions {
  name?: string;
  width?: number;
  vAlign?: Cell['vAlign'];
  direction?: Cell['direction'];
  alignItems?: Cell['alignItems'];
  borders?: Partial<BorderProperties>;
  padding?: [number, number, number, number];
  backgroundColor?: string;
}

const cell = (items: SignatureItem[], o: CellOptions = {}): Cell => ({
  id: uuidv4(),
  type: 'cell',
  displayName: o.name,
  items,
  width: o.width ?? 0,
  vAlign: o.vAlign ?? 'top',
  hAlign: 'left',
  direction: o.direction ?? 'column',
  alignItems: o.alignItems ?? (o.direction === 'row' ? 'center' : 'flex-start'),
  justifyContent: 'flex-start',
  borders: { ...noBorders(), ...o.borders },
  ...(o.padding ? pad(...o.padding) : pad()),
  backgroundColor: o.backgroundColor ?? '',
});

const row = (cells: Cell[], name: string, o: { pt?: number; pb?: number; bg?: string } = {}): RowItem => ({
  id: uuidv4(),
  type: ComponentType.Row,
  displayName: name,
  cells,
  borders: noBorders(),
  paddingTop: o.pt ?? 0,
  paddingBottom: o.pb ?? 0,
  backgroundColor: o.bg ?? '',
});

// Groups sit at the top level alongside rows; they share the row shape, so they're typed as rows there.
const group = (c: Cell, name: string, o: { pt?: number; pb?: number; bg?: string; radius?: number } = {}): RowItem => ({
  id: uuidv4(),
  type: ComponentType.Container,
  displayName: name,
  cells: [c],
  borders: { ...noBorders(), borderRadius: o.radius ?? 0 },
  paddingTop: o.pt ?? 0,
  paddingBottom: o.pb ?? 0,
  backgroundColor: o.bg ?? '',
} as ContainerItem as unknown as RowItem);

const text = (
  name: string,
  field: string | undefined,
  content: string,
  style: { size?: number; weight?: string; color?: string; link?: string; tel?: boolean; padding?: [number, number, number, number] } = {}
): TextItem => ({
  id: uuidv4(),
  type: ComponentType.Text,
  displayName: name,
  content,
  contentMapping: field,
  fontSize: style.size ?? 13,
  fontWeight: style.weight ?? 'normal',
  lineHeight: 1.4,
  color: style.color ?? BODY,
  link: '',
  linkMapping: style.link,
  formatLinkAsTel: style.tel,
  fontFamily: 'Arial',
  conditionalFormats: [],
  ...(style.padding ? pad(...style.padding) : pad()),
});

const photo = (width: number, padding: [number, number, number, number] = [0, 0, 0, 0]): ImageItem => ({
  id: uuidv4(),
  type: ComponentType.Image,
  displayName: 'Photo',
  src: '',
  srcMapping: 'Photo',
  alt: 'Photo',
  width,
  link: '',
  ...pad(...padding),
});

const spacer = (height: number): SpacerItem => ({ id: uuidv4(), type: ComponentType.Spacer, displayName: 'Space', height, ...pad() });

const socials = (size: number, gap: number, padding: [number, number, number, number] = [0, 0, 0, 0]): SocialsItem => {
  const link = (network: SocialLink['network'], field: string): SocialLink => ({
    id: uuidv4(), network, url: '', urlMapping: field, text: '', iconType: 'prebuilt', width: size, height: size,
    spacingLeft: 0, spacingRight: 0, spacingBottom: 0, verticalOffset: 0,
  });
  return {
    id: uuidv4(),
    type: ComponentType.Socials,
    displayName: 'Social icons',
    links: [link('linkedin', 'LinkedIn'), link('instagram', 'Instagram')],
    iconColor: BRAND,
    layout: 'horizontal',
    gap,
    labelFontFamily: 'Arial',
    labelFontSize: 12,
    labelFontWeight: 'normal',
    labelColor: BODY,
    labelGap: 8,
    ...pad(...padding),
  };
};

const contacts = (layout: 'horizontal' | 'vertical', fields: ('Phone' | 'Email' | 'Website')[], gap: number): IconsItem => {
  const icon = { Phone: 'phone', Email: 'email', Website: 'website' } as const;
  return {
    id: uuidv4(),
    type: ComponentType.Icons,
    displayName: 'Contact details',
    links: fields.map((field): IconLink => ({
      id: uuidv4(), icon: icon[field], url: '', urlMapping: field, text: '', textMapping: field,
      formatLinkAsTel: field === 'Phone', iconType: 'prebuilt', width: 14, height: 14,
      spacingLeft: 0, spacingRight: 0, spacingBottom: 0, verticalOffset: 0,
    })),
    iconColor: BRAND,
    layout,
    gap,
    labelFontFamily: 'Arial',
    labelFontSize: 13,
    labelFontWeight: 'normal',
    labelColor: BODY,
    labelGap: 8,
    ...pad(),
  };
};

const divider = (width: number, color: string, height = 2, padding: [number, number, number, number] = [0, 0, 0, 0]): DividerItem => ({
  id: uuidv4(), type: ComponentType.Divider, displayName: 'Line', height, width, widthUnit: 'px', color, ...pad(...padding),
});

const button = (label: string): ButtonItem => ({
  id: uuidv4(),
  type: ComponentType.Button,
  displayName: 'Button',
  text: label,
  link: '',
  backgroundColor: BRAND,
  textColor: '#FFFFFF',
  fontSize: 13,
  fontWeight: 'bold',
  borderRadius: 6,
  fontFamily: 'Arial',
  ...pad(),
});

export interface PresetInfo {
  id: string;
  name: string;
  description: string;
  build: () => SignatureTemplate;
}

export const PRESETS: PresetInfo[] = [
  {
    id: 'preset-classic',
    name: 'Classic',
    description: 'Photo, details and social icons',
    build: () => ({
      id: 'preset-classic',
      name: 'Classic',
      maxWidth: 520,
      tableProperties: { border: 0, cellSpacing: 0 },
      rows: [
        row([
          cell([photo(84)], { name: 'Photo column', width: 104, padding: [0, 20, 0, 0] }),
          cell([
            text('Name', 'Name', '{{Name}}', { size: 18, weight: 'bold', color: INK }),
            text('Job title', 'Title', '{{Title}}', { color: SOFT, padding: [2, 0, 0, 0] }),
            text('Company', 'Company', '{{Company}}', { color: BRAND, weight: 'bold' }),
            spacer(10),
            contacts('vertical', ['Phone', 'Email', 'Website'], 4),
            spacer(12),
            socials(20, 8),
          ], { name: 'Details column', borders: { borderLeft: 1 }, padding: [0, 0, 0, 20] }),
        ], 'Photo and details'),
      ],
    }),
  },
  {
    id: 'preset-minimal',
    name: 'Minimal',
    description: 'Just text, quick to read',
    build: () => ({
      id: 'preset-minimal',
      name: 'Minimal',
      maxWidth: 480,
      tableProperties: { border: 0, cellSpacing: 0 },
      rows: [
        group(cell([
          text('Name', 'Name', '{{Name}}', { size: 16, weight: 'bold', color: INK }),
          text('Job title', 'Title', '{{Title}}', { color: SOFT }),
          text('Company', 'Company', '{{Company}}', { color: SOFT }),
          spacer(10),
          text('Phone', 'Phone', '{{Phone}}', { size: 12, color: SOFT, link: 'Phone', tel: true }),
          text('Email', 'Email', '{{Email}}', { size: 12, color: SOFT, link: 'Email' }),
          text('Website', 'Website', '{{Website}}', { size: 12, weight: 'bold', color: BRAND, link: 'Website' }),
        ], { name: 'Text' }), 'Details'),
      ],
    }),
  },
  {
    id: 'preset-company',
    name: 'Company first',
    description: 'Your company leads, then you',
    build: () => ({
      id: 'preset-company',
      name: 'Company first',
      maxWidth: 520,
      tableProperties: { border: 0, cellSpacing: 0 },
      rows: [
        group(cell([
          text('Company', 'Company', '{{Company}}', { size: 13, weight: 'bold', color: BRAND }),
          divider(36, BRAND, 2, [8, 0, 10, 0]),
          text('Name', 'Name', '{{Name}}', { size: 16, weight: 'bold', color: INK }),
          text('Job title', 'Title', '{{Title}}', { color: SOFT }),
          spacer(10),
          contacts('horizontal', ['Phone', 'Email'], 16),
          spacer(10),
          socials(20, 8),
        ], { name: 'Content' }), 'Company and details'),
      ],
    }),
  },
  {
    id: 'preset-button',
    name: 'With a button',
    description: 'Adds a call to action',
    build: () => ({
      id: 'preset-button',
      name: 'With a button',
      maxWidth: 520,
      tableProperties: { border: 0, cellSpacing: 0 },
      rows: [
        row([
          cell([photo(60)], { name: 'Photo column', width: 76, vAlign: 'middle', padding: [0, 16, 0, 0] }),
          cell([
            text('Name', 'Name', '{{Name}}', { size: 15, weight: 'bold', color: INK }),
            text('Job title', 'Title', '{{Title}}', { color: SOFT }),
            text('Company', 'Company', '{{Company}}', { color: SOFT }),
            contacts('horizontal', ['Phone', 'Email'], 14),
          ], { name: 'Details column', vAlign: 'middle' }),
        ], 'Photo and details', { pb: 14 }),
        group(cell([
          text('Message', undefined, 'Let’s talk about your project', { weight: 'bold', color: '#134E48', padding: [0, 16, 0, 0] }),
          button('Book a call'),
        ], { name: 'Message and button', direction: 'row', padding: [10, 12, 10, 12] }), 'Call to action', { radius: 8, bg: '#ECF6F4' }),
      ],
    }),
  },
];

/** Templates in the shape the template library uses. Each call builds fresh ids. */
export const presets: SignatureTemplate[] = PRESETS.map(p => p.build());
