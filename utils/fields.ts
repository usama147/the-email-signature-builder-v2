import { ComponentType, FieldMatch, RowItem, SignatureItem } from '../types';

// The details a signature can be filled from. Templates refer to these by key; in single mode the
// person types them in, in bulk mode each one is matched to a spreadsheet column.
export interface FieldDef {
  key: string;
  label: string;
  inputType: 'text' | 'tel' | 'email' | 'url';
  placeholder: string;
  help?: string;
  synonyms: string[];
}

export const FIELDS: FieldDef[] = [
  { key: 'Name', label: 'Full name', inputType: 'text', placeholder: 'Amara Okafor', synonyms: ['name', 'fullname', 'employeename', 'displayname', 'firstandlastname'] },
  { key: 'Title', label: 'Job title', inputType: 'text', placeholder: 'Head of Partnerships', synonyms: ['title', 'jobtitle', 'position', 'role', 'designation', 'job'] },
  { key: 'Company', label: 'Company', inputType: 'text', placeholder: 'Northwind Studio', synonyms: ['company', 'companyname', 'organisation', 'organization', 'org', 'business', 'employer'] },
  { key: 'Phone', label: 'Phone', inputType: 'tel', placeholder: '+1 (555) 014-2290', help: 'On phones, people can tap it to call you.', synonyms: ['phone', 'phonenumber', 'mobile', 'mobilenumber', 'mobilephone', 'cell', 'cellphone', 'telephone', 'tel', 'directline', 'workphone'] },
  { key: 'Email', label: 'Email', inputType: 'email', placeholder: 'amara@northwind.example', synonyms: ['email', 'emailaddress', 'mail', 'workemail'] },
  { key: 'Website', label: 'Website', inputType: 'url', placeholder: 'northwind.example', synonyms: ['website', 'websiteurl', 'web', 'site', 'url', 'homepage'] },
  { key: 'LinkedIn', label: 'LinkedIn', inputType: 'url', placeholder: 'linkedin.com/in/your-name', synonyms: ['linkedin', 'linkedinurl', 'linkedinprofile', 'linkedinlink'] },
  { key: 'Instagram', label: 'Instagram', inputType: 'url', placeholder: 'instagram.com/your-name', synonyms: ['instagram', 'instagramurl', 'ig', 'insta'] },
  { key: 'Photo', label: 'Photo or logo (image link)', inputType: 'url', placeholder: 'https://…/photo.jpg', help: 'Use an image that’s already online, like the logo on your company website. Square works best.', synonyms: ['photo', 'photourl', 'headshot', 'headshoturl', 'image', 'imageurl', 'avatar', 'picture', 'profilephoto', 'logo', 'logourl'] },
];

// Shown in template previews until the person has typed any details of their own.
export const SAMPLE_DETAILS: Record<string, string> = {
  Name: 'Amara Okafor',
  Title: 'Head of Partnerships',
  Company: 'Northwind Studio',
  Phone: '+1 (555) 014-2290',
  Email: 'amara@northwind.example',
  Website: 'northwind.example',
  LinkedIn: 'linkedin.com/in/amara-okafor',
  Instagram: 'instagram.com/northwind',
  Photo: '',
};

export const normalizeKey = (value: string): string => value.toLowerCase().replace(/[^a-z0-9]/g, '');

export function fieldDef(key: string): FieldDef | undefined {
  return FIELDS.find(f => f.key === key);
}

export function fieldLabel(key: string): string {
  const def = fieldDef(key);
  if (def) return def.key === 'Photo' ? 'Photo' : def.label;
  return key;
}

/** Finds the spreadsheet column that best fits a field, by exact name first and then by common alternatives. */
export function autoMatchColumn(key: string, headers: string[]): string | undefined {
  const nk = normalizeKey(key);
  const exact = headers.find(h => normalizeKey(h) === nk);
  if (exact) return exact;
  const def = fieldDef(key) || FIELDS.find(f => f.synonyms.includes(nk));
  if (!def) return undefined;
  for (const syn of def.synonyms) {
    const h = headers.find(header => normalizeKey(header) === syn);
    if (h) return h;
  }
  for (const syn of def.synonyms) {
    if (syn.length < 4) continue;
    const h = headers.find(header => normalizeKey(header).includes(syn));
    if (h) return h;
  }
  return undefined;
}

/** Every field key the design reads from, in the order they appear. */
export function collectMappingKeys(rows: RowItem[]): string[] {
  const keys: string[] = [];
  const add = (key?: string) => {
    if (key && !keys.includes(key)) keys.push(key);
  };
  const visit = (items: SignatureItem[]) => {
    for (const item of items) {
      switch (item.type) {
        case ComponentType.Row:
        case ComponentType.Container:
          item.cells.forEach(cell => visit(cell.items));
          break;
        case ComponentType.Text:
          add(item.contentMapping);
          add(item.linkMapping);
          break;
        case ComponentType.Image:
          add(item.srcMapping);
          add(item.linkMapping);
          break;
        case ComponentType.Button:
          add(item.textMapping);
          add(item.linkMapping);
          break;
        case ComponentType.Socials:
        case ComponentType.Icons:
          item.links.forEach(link => {
            add(link.textMapping);
            add(link.urlMapping);
            add(link.customIconUrlMapping);
          });
          break;
      }
    }
  };
  rows.forEach(row => row.cells.forEach(cell => visit(cell.items)));
  return keys;
}

/** The match for one field: what the person chose, or the automatic guess. */
export function matchFor(key: string, headers: string[], match: FieldMatch): { column?: string; fixed?: string } {
  const chosen = match[key];
  if (chosen && (chosen.column ? headers.includes(chosen.column) : chosen.fixed !== undefined)) return chosen;
  const column = autoMatchColumn(key, headers);
  return column ? { column } : { fixed: '' };
}

/** The values one spreadsheet row gives each field the design uses. */
export function buildRowData(row: Record<string, string>, keys: string[], headers: string[], match: FieldMatch): Record<string, string> {
  const data: Record<string, string> = { ...row };
  for (const key of keys) {
    const m = matchFor(key, headers, match);
    data[key] = m.column ? (row[m.column] ?? '') : (m.fixed ?? '');
  }
  return data;
}

/** Fills every field the design uses, so a missing detail resolves to empty instead of the template's placeholder. */
export function buildDetailsData(details: Record<string, string>, keys: string[]): Record<string, string> {
  const data: Record<string, string> = { ...details };
  for (const key of keys) data[key] = details[key] ?? '';
  return data;
}

export function hasAnyDetails(details: Record<string, string>): boolean {
  return Object.values(details).some(v => v && v.trim());
}

/** A short name for a person or row, used in lists and file names. */
export function displayNameFor(data: Record<string, string>, fallback: string): string {
  const direct = data.Name || data.name || data['Full Name'] || data.fullName;
  if (direct && direct.trim()) return direct.trim();
  const nameKey = Object.keys(data).find(k => /name/i.test(k) && data[k]?.trim());
  return nameKey ? data[nameKey].trim() : fallback;
}
