import React from 'react';
import { TextItem, ImageItem, SocialsItem, IconsItem, SpacerItem, DividerItem, ButtonItem, SocialLink, IconLink } from '../../types';
import { SocialIcon, ContactIcon } from '../icons';
import { getFontStack } from '../../utils/fontUtils';
import { useFieldContext } from '../../state/FieldContext';
import { escapeHtml } from '../../utils/htmlGenerator';

// How each part looks on the editor canvas. Field values come from FieldContext, so the canvas shows real
// details instead of {{placeholders}}; an empty field shows a dashed chip that won't appear in the email.

const chipStyle: React.CSSProperties = {
  display: 'inline-block',
  padding: '1px 6px',
  border: '1px dashed #9AA3AF',
  borderRadius: 4,
  color: '#5F6672',
  background: '#F8F9FB',
  fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif",
  fontSize: 12,
  fontWeight: 500,
  lineHeight: '18px',
  whiteSpace: 'nowrap',
};

function EmptyField({ label }: { label: string }) {
  return (
    <span style={chipStyle} title="Empty, so it won’t show in the email">
      {label}
    </span>
  );
}

/** The value of a mapped field: a string, or null when there is nothing to show. */
function useMapped() {
  const { data, labelFor } = useFieldContext();
  return {
    labelFor,
    value: (mapping?: string): string | null => {
      if (!mapping) return null;
      const v = data?.[mapping];
      return v !== undefined && v !== null && String(v).trim() !== '' ? String(v) : null;
    },
    hasData: !!data,
  };
}

export const TextComponent: React.FC<TextItem> = (item) => {
  const { value, labelFor } = useMapped();
  const style: React.CSSProperties = {
    fontSize: `${item.fontSize}px`,
    fontWeight: item.fontWeight as React.CSSProperties['fontWeight'],
    color: item.color,
    margin: 0,
    padding: 0,
    lineHeight: item.lineHeight,
    wordBreak: 'break-word',
    display: 'inline-block',
    fontFamily: getFontStack(item.fontFamily),
  };

  if (item.contentMapping) {
    const mapped = value(item.contentMapping);
    if (mapped === null) return <EmptyField label={labelFor(item.contentMapping)} />;
    return <div style={style}>{mapped}</div>;
  }

  const isHtml = /<[a-z][\s\S]*>/i.test(item.content);
  const html = isHtml ? item.content : escapeHtml(item.content).replace(/\n/g, '<br />');
  return <div style={style} dangerouslySetInnerHTML={{ __html: html || '&nbsp;' }} />;
};

export const ImageComponent: React.FC<ImageItem> = (item) => {
  const { value, labelFor } = useMapped();
  const src = item.srcMapping ? value(item.srcMapping) : item.src?.trim() || null;
  if (src) {
    return <img src={src} alt={item.alt} width={item.width} style={{ display: 'block', maxWidth: '100%' }} />;
  }
  const size = Math.max(40, Math.min(item.width || 80, 160));
  const label = item.srcMapping ? labelFor(item.srcMapping) : 'Image';
  return (
    <div
      title={item.srcMapping ? 'Empty, so it won’t show in the email' : 'Add an image link in the panel on the right'}
      style={{
        width: size,
        height: Math.round(size * 0.8),
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        border: '1px dashed #9AA3AF',
        borderRadius: 6,
        background: '#F8F9FB',
        color: '#5F6672',
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif",
        fontSize: 11,
        fontWeight: 500,
      }}
    >
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 5h16v14H4zM20 15l-5-5-9 9M8.5 7.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3z" />
      </svg>
      {label}
    </div>
  );
};

function IconList({ item, renderIcon }: { item: SocialsItem | IconsItem; renderIcon: (link: SocialLink | IconLink) => React.ReactNode }) {
  const { value, labelFor, hasData } = useMapped();
  const isVertical = item.layout === 'vertical';
  const labelStyle: React.CSSProperties = {
    fontFamily: getFontStack(item.labelFontFamily || 'Arial'),
    fontSize: `${item.labelFontSize || 12}px`,
    fontWeight: (item.labelFontWeight || 'normal') as React.CSSProperties['fontWeight'],
    color: item.labelColor || '#333333',
    marginLeft: `${item.labelGap !== undefined ? item.labelGap : 8}px`,
    lineHeight: 1.2,
  };

  return (
    <div style={{ display: 'flex', flexDirection: isVertical ? 'column' : 'row', flexWrap: 'wrap', alignItems: isVertical ? 'flex-start' : 'center', gap: `${item.gap ?? 10}px` }}>
      {(item.links as (SocialLink | IconLink)[]).map(link => {
        const text = link.textMapping ? value(link.textMapping) : link.text || null;
        // A link whose field is empty is left out of the email, so it is shown faded here.
        const leftOut = hasData && ((link.urlMapping && value(link.urlMapping) === null) || (link.textMapping && text === null));
        return (
          <span
            key={link.id}
            style={{ display: 'flex', alignItems: 'center', position: 'relative', top: `${link.verticalOffset || 0}px`, opacity: leftOut ? 0.45 : 1 }}
            title={leftOut ? 'Empty, so it won’t show in the email' : undefined}
          >
            {renderIcon(link)}
            {link.textMapping && text === null ? (
              <span style={{ marginLeft: labelStyle.marginLeft }}><EmptyField label={labelFor(link.textMapping)} /></span>
            ) : text ? (
              link.textMapping ? <span style={labelStyle}>{text}</span> : <span style={labelStyle} dangerouslySetInnerHTML={{ __html: text }} />
            ) : null}
          </span>
        );
      })}
    </div>
  );
}

export const SocialsComponent: React.FC<SocialsItem> = (item) => {
  const { value } = useMapped();
  return (
    <IconList
      item={item}
      renderIcon={link => {
        if (link.iconType === 'custom') {
          const src = link.customIconUrlMapping ? value(link.customIconUrlMapping) : link.customIconUrl;
          return src ? <img src={src} width={link.width} height={link.height} alt="" /> : <span style={{ width: link.width, height: link.height, border: '1px dashed #9AA3AF', borderRadius: 4, display: 'inline-block' }} />;
        }
        return <SocialIcon network={(link as SocialLink).network} width={link.width} height={link.height} color={item.iconColor} />;
      }}
    />
  );
};

export const IconsComponent: React.FC<IconsItem> = (item) => {
  const { value } = useMapped();
  return (
    <IconList
      item={item}
      renderIcon={link => {
        if (link.iconType === 'custom') {
          const src = link.customIconUrlMapping ? value(link.customIconUrlMapping) : link.customIconUrl;
          return src ? <img src={src} width={link.width} height={link.height} alt="" /> : <span style={{ width: link.width, height: link.height, border: '1px dashed #9AA3AF', borderRadius: 4, display: 'inline-block' }} />;
        }
        return <ContactIcon icon={(link as IconLink).icon} width={link.width} height={link.height} color={item.iconColor} />;
      }}
    />
  );
};

export const SpacerComponent: React.FC<SpacerItem> = (item) => (
  <div style={{ width: '100%', height: `${item.height}px`, lineHeight: `${item.height}px`, fontSize: '1px' }}>&nbsp;</div>
);

export const DividerComponent: React.FC<DividerItem> = (item) => (
  <div style={{ width: `${item.width}${item.widthUnit}`, maxWidth: '100%', height: `${item.height}px`, background: item.color }} />
);

export const ButtonComponent: React.FC<ButtonItem> = (item) => {
  const { value, labelFor } = useMapped();
  const style: React.CSSProperties = {
    background: item.backgroundColor,
    color: item.textColor,
    fontSize: `${item.fontSize}px`,
    fontWeight: item.fontWeight as React.CSSProperties['fontWeight'],
    borderRadius: `${item.borderRadius}px`,
    padding: '8px 16px',
    display: 'inline-block',
    textAlign: 'center',
    fontFamily: getFontStack(item.fontFamily),
  };
  if (item.textMapping) {
    const mapped = value(item.textMapping);
    if (mapped === null) return <EmptyField label={labelFor(item.textMapping)} />;
    return <span style={style}>{mapped}</span>;
  }
  return <span style={style}>{item.text}</span>;
};
