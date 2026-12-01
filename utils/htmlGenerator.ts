
import { RowItem, SignatureItem, ComponentType, TextItem, ImageItem, SocialsItem, IconsItem, IconLink, SpacerItem, DividerItem, ButtonItem, SocialLink, TableProperties, Cell, CustomFont, ConditionalFormat, ContainerItem } from '../types';
import { getFontStack } from './fontUtils';

// Returns a 3- or 6-digit hex color without '#', as api/icon.ts expects.
const toHexColor = (color: string): string => {
    const value = (color || '').trim();
    const hex = value.match(/^#?([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
    if (hex) return hex[1].slice(0, 6);
    const rgb = value.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i);
    if (rgb) return rgb.slice(1, 4).map(n => Math.min(255, Number(n)).toString(16).padStart(2, '0')).join('');
    return '555555';
};

// Built-in icons are PNGs rendered by the Vercel Function in api/icon.ts, because Gmail and Outlook
// don't display inline SVG. The URL is absolute so it works once the signature is pasted into an email client.
const prebuiltIconUrl = (set: 'social' | 'contact', name: string, color: string, width: number, height: number): string => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    return `${origin}/api/icon?set=${set}&name=${encodeURIComponent(name)}&color=${toHexColor(color)}&w=${Math.round(width)}&h=${Math.round(height)}`;
};

const encodeHtmlEntities = (text: string): string => {
    const entities: {[key: string]: string} = {
        '¢': '&cent;', '£': '&pound;', '¥': '&yen;', '€': '&euro;', '©': '&copy;', '®': '&reg;',
        'ä': '&auml;', 'ö': '&ouml;', 'ü': '&uuml;', 'Ä': '&Auml;', 'Ö': '&Ouml;', 'Ü': '&Uuml;', 'ß': '&szlig;',
        'à': '&agrave;', 'á': '&aacute;', 'â': '&acirc;', 'ã': '&atilde;', 'å': '&aring;', 'æ': '&aelig;',
        'ç': '&ccedil;', 'è': '&egrave;', 'é': '&eacute;', 'ê': '&ecirc;', 'ë': '&euml;', 'ì': '&igrave;',
        'í': '&iacute;', 'î': '&icirc;', 'ï': '&iuml;', 'ð': '&eth;', 'ñ': '&ntilde;', 'ò': '&ograve;',
        'ó': '&oacute;', 'ô': '&ocirc;', 'õ': '&otilde;', 'ø': '&oslash;', 'ù': '&ugrave;', 'ú': '&uacute;',
        'û': '&ucirc;', 'ý': '&yacute;', 'þ': '&thorn;', 'ÿ': '&yuml;',
    };
    return text.replace(/[¢£¥€©®äöüÄÖÜßàáâãåæçèéêëìíîïðñòóôõøùúûýþÿ]/g, char => entities[char]);
};

const formatTelLink = (phoneNumber: string): string => {
    if (!phoneNumber) return '';
    const cleanedNumber = phoneNumber.replace(/[^\d+]/g, '');
    return `tel:${cleanedNumber}`;
}

/**
 * Turns what people type into a working link: phone numbers become tel:, email addresses mailto:,
 * and bare domains like "example.com" get https://. Links that already have a scheme are left alone.
 */
export const toHref = (value: string, asTel = false): string => {
    const raw = (value || '').trim();
    if (!raw) return '';
    if (asTel) return formatTelLink(raw);
    if (/^[a-z][a-z0-9+.-]*:/i.test(raw) || raw.startsWith('#') || raw.startsWith('/')) return raw;
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) return `mailto:${raw}`;
    if (/^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+([/?#].*)?$/i.test(raw)) return `https://${raw}`;
    return raw;
};

// Escapes a value for use as HTML text or inside a double-quoted attribute.
export const escapeHtml = (text: string): string =>
    String(text ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

// Escapes plain text but keeps entities that are already there (e.g. a CSV value escaped by resolveMappings).
const escapeText = (text: string): string =>
    text.replace(/&(?!#?[a-zA-Z0-9]+;)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const looksLikeHtml = (text: string): boolean => /<[a-z][\s\S]*>/i.test(text);

// Content written in the WYSIWYG editor is HTML and is kept as-is; anything else is treated as plain text.
const toSafeHtml = (text: string): string =>
    looksLikeHtml(text) ? text : encodeHtmlEntities(escapeText(text)).replace(/\n/g, '<br />');

function applyConditionalFormats(htmlContent: string, formats: ConditionalFormat[]): string {
    if (!formats || formats.length === 0) {
        return htmlContent;
    }
    let processedHtml = htmlContent;

    formats.forEach(({ textToMatch, format, scopeWord }) => {
        if (!textToMatch) return;
        const tag = format === 'bold' ? 'b' : 'sup';
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = processedHtml;

        const walk = (node: Node) => {
            if (node.nodeType === 3) {
                const textNode = node as Text;
                // textContent is decoded text, so escape every piece before it is turned back into HTML.
                const text = textNode.textContent || '';
                const wrapMatches = (value: string) =>
                    value.split(textToMatch).map(escapeHtml).join(`<${tag}>${escapeHtml(textToMatch)}</${tag}>`);
                let newHtml: string | null = null;
                if (scopeWord) {
                    if (text.includes(scopeWord) && scopeWord.includes(textToMatch)) {
                        newHtml = text.split(scopeWord).map(escapeHtml).join(wrapMatches(scopeWord));
                    }
                } else if (text.includes(textToMatch)) {
                    newHtml = wrapMatches(text);
                }
                if (newHtml !== null) {
                    const fragment = document.createRange().createContextualFragment(newHtml);
                    if (textNode.parentNode) {
                        textNode.parentNode.replaceChild(fragment, textNode);
                    }
                }
            } else if (node.nodeType === 1) {
                const tagName = (node as Element).tagName.toLowerCase();
                if (tagName !== 'b' && tagName !== 'sup') {
                    Array.from(node.childNodes).forEach(walk);
                }
            }
        };
        walk(tempDiv);
        processedHtml = tempDiv.innerHTML;
    });
    return processedHtml;
}

// Helper to parse background values (solid vs gradient) for Outlook compatibility
function getBackgroundProps(value: string | undefined): { style: string; bgcolorAttr: string } {
    if (!value) return { style: '', bgcolorAttr: '' };
    
    if (value.includes('gradient')) {
        // Extract start color for fallback
        // Matches first hex code or color name in the gradient string roughly
        const colorMatch = value.match(/#[0-9a-fA-F]{3,6}|rgba?\(.*?\)|[a-z]+/);
        const fallback = colorMatch ? colorMatch[0] : '#ffffff';
        return {
            style: `background: ${value};`,
            bgcolorAttr: `bgcolor="${fallback}"`
        };
    }
    
    return {
        style: `background-color: ${value};`,
        bgcolorAttr: `bgcolor="${value}"`
    };
}


// Forward declaration needed if strict
// function generateRowHtml(...) 

function generateComponentHtml(item: SignatureItem, isEditable = false): string {
  const editableAttr = isEditable ? ' contenteditable="true" spellcheck="false"' : '';
  switch (item.type) {
    case ComponentType.Row:
    case ComponentType.Container:
        // Recursive call for nested rows/containers. generateRowHtml returns a <tr>, so it needs its own table here.
        return `<table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse: collapse; width: 100%;"><tbody>${generateRowHtml(item as RowItem, isEditable)}</tbody></table>`;
    case ComponentType.Text: {
      const { content, fontSize, fontWeight, color, link, fontFamily, formatLinkAsTel, conditionalFormats, lineHeight } = item as TextItem;
      const fontStack = getFontStack(fontFamily);
      const style = `font-family: ${fontStack}; font-size: ${fontSize}px; font-weight: ${fontWeight}; color: ${color}; margin: 0; padding: 0; line-height: ${lineHeight}; word-break: break-word;`;
      
      let htmlContent = toSafeHtml(content);

      if (conditionalFormats && conditionalFormats.length > 0) {
          htmlContent = applyConditionalFormats(htmlContent, conditionalFormats);
      }

      if (link) {
          const finalLink = toHref(link, formatLinkAsTel);
          const linkStyle = `text-decoration: none; ${style}`;
          const telAttr = (isEditable && formatLinkAsTel) ? ' data-editable-tel="true"' : '';
          return `<a href="${escapeHtml(finalLink)}" target="_blank" style="${linkStyle}"${telAttr}${editableAttr}>${htmlContent}</a>`;
      }
      return `<div style="${style}"${editableAttr}>${htmlContent}</div>`;
    }
    case ComponentType.Image: {
      const { src, alt, width, link, formatLinkAsTel } = item as ImageItem;
      // An image with no address would show as a broken picture in the email, so it is left out.
      if (!src || !src.trim()) return '';
      const imgSrc = src;
      const imgTag = `<img src="${escapeHtml(imgSrc)}" alt="${encodeHtmlEntities(escapeHtml(alt))}" width="${width}" border="0" style="display: block; border: 0; max-width: 100%;" />`;
      if (link) {
        if (isEditable && formatLinkAsTel) {
            return imgTag;
        }
        const finalLink = toHref(link, formatLinkAsTel);
        return `<a href="${escapeHtml(finalLink)}" target="_blank">${imgTag}</a>`;
      }
      return imgTag;
    }
    case ComponentType.Socials: {
      const { links, iconColor, layout, labelFontFamily, labelFontSize, labelFontWeight, labelColor, labelGap, gap: parentGap } = item as SocialsItem;
      const fontStack = getFontStack(labelFontFamily || 'Arial');
      const labelStyle = `font-family: ${fontStack}; font-size: ${labelFontSize || 12}px; font-weight: ${labelFontWeight || 'normal'}; color: ${labelColor || '#333333'}; line-height: 1.2;`;
      const isVertical = layout === 'vertical';
      const gapValue = parentGap !== undefined ? parentGap : 8;
      const labelGapValue = labelGap !== undefined ? labelGap : 8;

      const iconsHtml = links.map((link, index) => {
          const commonStyles: string[] = [];
          if (isVertical) {
              commonStyles.push('display: block;');
              // Apply gap unless it's the last item
              const marginBottom = (link.spacingBottom || 0) || (index < links.length - 1 ? gapValue : 0);
              if (marginBottom > 0) {
                  commonStyles.push(`margin-bottom: ${marginBottom}px;`);
              }
          } else {
              commonStyles.push('display: inline-block;');
              const marginLeft = link.spacingLeft || 0;
              if (marginLeft > 0) {
                  commonStyles.push(`margin-left: ${marginLeft}px;`);
              }
              // Apply gap unless it's the last item
              const marginRight = (link.spacingRight || 0) || (index < links.length - 1 ? gapValue : 0);
              if (marginRight > 0) {
                  commonStyles.push(`margin-right: ${marginRight}px;`);
              }
          }
          if (link.verticalOffset !== 0 && link.verticalOffset !== undefined) {
               commonStyles.push('position: relative;');
               commonStyles.push(`top: ${link.verticalOffset}px;`);
          }
          const iconKey = link.network;
          const iconSource = link.iconType === 'custom' && link.customIconUrl ? 'custom' : 'prebuilt';
          let iconHtml: string;
          if (link.iconType === 'custom' && link.customIconUrl) {
              iconHtml = `<img src="${escapeHtml(link.customIconUrl)}" width="${link.width}" height="${link.height}" alt="${link.network} icon" border="0" style="display: block; border: 0;" />`;
          } else {
              iconHtml = `<img src="${escapeHtml(prebuiltIconUrl('social', link.network, iconColor, link.width, link.height))}" width="${link.width}" height="${link.height}" alt="${link.network} icon" border="0" style="display: block; border: 0;" />`;
          }
          
          const finalLink = escapeHtml(toHref(link.url, link.formatLinkAsTel));
          
          if (link.text) {
               const textStyle = `${labelStyle} padding-left: ${labelGapValue}px; text-decoration: none;`;
               const tableStyles = `display: inline-table; vertical-align: middle; ${commonStyles.join(' ')}`;
               const linkStart = `<a href="${finalLink}" target="_blank" style="text-decoration: none;">`;
               const linkEnd = `</a>`;
               
               return `
                <table cellpadding="0" cellspacing="0" border="0" style="${tableStyles}" data-key="${iconKey}" data-icon-source="${iconSource}">
                    <tr>
                        <td valign="middle" style="line-height: 0;">${linkStart}${iconHtml}${linkEnd}</td>
                        <td valign="middle" style="${textStyle}">${linkStart}${toSafeHtml(link.text)}${linkEnd}</td>
                    </tr>
                </table>
               `;
          } else {
              const linkStyles = ['text-decoration: none;', ...commonStyles];
              return `<a href="${finalLink}" target="_blank" style="${linkStyles.join(' ')}" data-key="${iconKey}" data-icon-source="${iconSource}">${iconHtml}</a>`;
          }
      }).join('');
      // data-* attributes let htmlParser rebuild this component (icon keys and spacing can't be read back from the markup alone).
      return `<div data-layout="${layout}" data-gap="${gapValue}" data-icon-color="${escapeHtml(iconColor)}">${iconsHtml}</div>`;
    }
    case ComponentType.Icons: {
      const { links, iconColor, layout, labelFontFamily, labelFontSize, labelFontWeight, labelColor, labelGap, gap: parentGap } = item as IconsItem;
      const fontStack = getFontStack(labelFontFamily || 'Arial');
      const labelStyle = `font-family: ${fontStack}; font-size: ${labelFontSize || 12}px; font-weight: ${labelFontWeight || 'normal'}; color: ${labelColor || '#333333'}; line-height: 1.2;`;
      const isVertical = layout === 'vertical';
      const gapValue = parentGap !== undefined ? parentGap : 8;
      const labelGapValue = labelGap !== undefined ? labelGap : 8;

      const iconsHtml = links.map((link, index) => {
          const commonStyles: string[] = [];
          if (isVertical) {
              commonStyles.push('display: block;');
              // Apply gap unless it's the last item
              const marginBottom = (link.spacingBottom || 0) || (index < links.length - 1 ? gapValue : 0);
              if (marginBottom > 0) {
                  commonStyles.push(`margin-bottom: ${marginBottom}px;`);
              }
          } else {
              commonStyles.push('display: inline-block;');
              const marginLeft = link.spacingLeft || 0;
              if (marginLeft > 0) {
                  commonStyles.push(`margin-left: ${marginLeft}px;`);
              }
              // Apply gap unless it's the last item
              const marginRight = (link.spacingRight || 0) || (index < links.length - 1 ? gapValue : 0);
              if (marginRight > 0) {
                  commonStyles.push(`margin-right: ${marginRight}px;`);
              }
          }
          if (link.verticalOffset !== 0 && link.verticalOffset !== undefined) {
               commonStyles.push('position: relative;');
               commonStyles.push(`top: ${link.verticalOffset}px;`);
          }
          const iconKey = link.icon;
          const iconSource = link.iconType === 'custom' && link.customIconUrl ? 'custom' : 'prebuilt';
          let iconHtml: string;
          if (link.iconType === 'custom' && link.customIconUrl) {
              iconHtml = `<img src="${escapeHtml(link.customIconUrl)}" width="${link.width}" height="${link.height}" alt="contact icon" border="0" style="display: block; border: 0;" />`;
          } else {
              iconHtml = `<img src="${escapeHtml(prebuiltIconUrl('contact', link.icon, iconColor, link.width, link.height))}" width="${link.width}" height="${link.height}" alt="${link.icon} icon" border="0" style="display: block; border: 0;" />`;
          }
          
          const finalLink = escapeHtml(toHref(link.url, link.formatLinkAsTel));
          
          if (link.text) {
               const textStyle = `${labelStyle} padding-left: ${labelGapValue}px; text-decoration: none;`;
               const tableStyles = `display: inline-table; vertical-align: middle; ${commonStyles.join(' ')}`;
               const linkStart = `<a href="${finalLink}" target="_blank" style="text-decoration: none;">`;
               const linkEnd = `</a>`;
               
               return `
                <table cellpadding="0" cellspacing="0" border="0" style="${tableStyles}" data-key="${iconKey}" data-icon-source="${iconSource}">
                    <tr>
                        <td valign="middle" style="line-height: 0;">${linkStart}${iconHtml}${linkEnd}</td>
                        <td valign="middle" style="${textStyle}">${linkStart}${toSafeHtml(link.text)}${linkEnd}</td>
                    </tr>
                </table>
               `;
          } else {
              const linkStyles = ['text-decoration: none;', ...commonStyles];
              return `<a href="${finalLink}" target="_blank" style="${linkStyles.join(' ')}" data-key="${iconKey}" data-icon-source="${iconSource}">${iconHtml}</a>`;
          }
      }).join('');
      // data-* attributes let htmlParser rebuild this component (icon keys and spacing can't be read back from the markup alone).
      return `<div data-layout="${layout}" data-gap="${gapValue}" data-icon-color="${escapeHtml(iconColor)}">${iconsHtml}</div>`;
    }
    case ComponentType.Spacer: {
      const { height } = item as SpacerItem;
      return `<div style="height: ${height}px; line-height: ${height}px; font-size: ${height}px;">&nbsp;</div>`;
    }
    case ComponentType.Divider: {
        const { height, color, width, widthUnit } = item as DividerItem;
        const { style, bgcolorAttr } = getBackgroundProps(color);
        return `
            <table cellpadding="0" cellspacing="0" border="0" width="${width}${widthUnit}" style="width: ${width}${widthUnit};">
                <tr>
                    <td ${bgcolorAttr} height="${height}" style="${style} height: ${height}px; line-height: ${height}px; font-size: 1px;">&nbsp;</td>
                </tr>
            </table>
        `;
    }
    case ComponentType.Button: {
        const { text, link, backgroundColor, textColor, fontSize, fontWeight, borderRadius, fontFamily, formatLinkAsTel } = item as ButtonItem;
        const fontStack = getFontStack(fontFamily);
        const finalLink = toHref(link, formatLinkAsTel);
        
        const { style: bgStyle, bgcolorAttr } = getBackgroundProps(backgroundColor);

        const buttonTable = `
            <table cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse;">
                <tr>
                    <td ${bgcolorAttr} style="${bgStyle} border-radius: ${borderRadius}px; padding: 8px 16px; text-align: center;">
                        <a href="${escapeHtml(finalLink)}" target="_blank" style="color: ${textColor}; font-family: ${fontStack}; font-size: ${fontSize}px; font-weight: ${fontWeight}; text-decoration: none; display: inline-block; border: none; cursor: pointer;">
                            ${encodeHtmlEntities(escapeHtml(text))}
                        </a>
                    </td>
                </tr>
            </table>
        `;
        return buttonTable;
    }
    default:
      return '';
  }
}

function generateCellStyles(cell: Cell): string {
    const styles: string[] = [];
    const { borders } = cell;

    if (cell.width > 0) {
        styles.push(`width: ${cell.width}px;`);
    }

    if (cell.height && cell.height > 0) {
        styles.push(`height: ${cell.height}px;`);
    }

    if (cell.backgroundColor) {
        const { style } = getBackgroundProps(cell.backgroundColor);
        styles.push(style);
    }

    if (borders.borderTop > 0) styles.push(`border-top: ${borders.borderTop}px solid ${borders.borderColor};`);
    if (borders.borderRight > 0) styles.push(`border-right: ${borders.borderRight}px solid ${borders.borderColor};`);
    if (borders.borderBottom > 0) styles.push(`border-bottom: ${borders.borderBottom}px solid ${borders.borderColor};`);
    if (borders.borderLeft > 0) styles.push(`border-left: ${borders.borderLeft}px solid ${borders.borderColor};`);

    if (borders.borderRadius > 0) {
        styles.push(`border-radius: ${borders.borderRadius}px;`);
    }
    
    const paddingTop = cell.paddingTop ?? 0;
    const paddingRight = cell.paddingRight ?? 0;
    const paddingBottom = cell.paddingBottom ?? 0;
    const paddingLeft = cell.paddingLeft ?? 0;
    
    if (paddingTop > 0 || paddingRight > 0 || paddingBottom > 0 || paddingLeft > 0) {
        styles.push(`padding: ${paddingTop}px ${paddingRight}px ${paddingBottom}px ${paddingLeft}px;`);
    }
    
    return styles.join(' ');
}

function generateRowHtml(row: RowItem, isEditable: boolean): string {
    const cellsHtml = row.cells.map(cell => {
        const isColumnLayout = cell.direction !== 'row'; // default column
        const alignItems = cell.alignItems || 'flex-start';
        const justifyContent = cell.justifyContent || 'flex-start';
        
        const innerItemsHtml = cell.items.map(item => {
            let align = 'left';
            let valign = 'top';

            if (isColumnLayout) {
                if (justifyContent === 'center') valign = 'middle';
                if (justifyContent === 'flex-end') valign = 'bottom';
                if (alignItems === 'center') align = 'center';
                if (alignItems === 'flex-end') align = 'right';
            } else {
                if (justifyContent === 'center') align = 'center';
                if (justifyContent === 'flex-end') align = 'right';
                if (alignItems === 'center') valign = 'middle';
                if (alignItems === 'flex-end') valign = 'bottom';
            }

            if (item.type === ComponentType.Spacer || item.type === ComponentType.Divider) {
                align = 'left';
            }

            const pt = item.paddingTop || 0;
            const pr = item.paddingRight || 0;
            const pb = item.paddingBottom || 0;
            const pl = item.paddingLeft || 0;
            const paddingStyle = `padding: ${pt}px ${pr}px ${pb}px ${pl}px;`;
            const content = generateComponentHtml(item, isEditable);

            // data-type tells htmlParser which component this cell holds.
            if (isColumnLayout) {
                return `<tr><td align="${align}" valign="${valign}" style="${paddingStyle} line-height: 1.4;" data-type="${item.type}">${content}</td></tr>`;
            } else {
                return `<td valign="${valign}" align="${align}" style="${paddingStyle} line-height: 1.4;" data-type="${item.type}">${content}</td>`;
            }
        }).join('');
        
        let innerComponentTable: string;
        
        const justifyStyle = justifyContent.startsWith('space') ? `justify-content: ${justifyContent}; display: flex;` : '';
        const width100 = justifyContent.startsWith('space') ? 'width="100%"' : '';
        const widthStyle = justifyContent.startsWith('space') ? 'width: 100%;' : '';
        
        if (isColumnLayout) {
             innerComponentTable = `<table cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse; width: 100%;"><tbody>${innerItemsHtml}</tbody></table>`;
        } else {
             innerComponentTable = `<table cellpadding="0" cellspacing="0" border="0" ${width100} style="border-collapse: collapse; ${justifyStyle} ${widthStyle}"><tbody><tr>${innerItemsHtml}</tr></tbody></table>`;
        }
        
        const widthAttr = cell.width > 0 ? `width="${cell.width}"` : '';
        const heightAttr = (cell.height && cell.height > 0) ? `height="${cell.height}"` : '';
        const cellStyles = generateCellStyles(cell);
        const { bgcolorAttr } = getBackgroundProps(cell.backgroundColor);

        return `<td ${widthAttr} ${heightAttr} valign="${cell.vAlign}" ${bgcolorAttr} style="${cellStyles}">${innerComponentTable}</td>`;
    }).join('');

    const rowBorderStyle: string[] = [];
    const { borders } = row;
    if (borders.borderTop > 0) rowBorderStyle.push(`border-top: ${borders.borderTop}px solid ${borders.borderColor};`);
    if (borders.borderRight > 0) rowBorderStyle.push(`border-right: ${borders.borderRight}px solid ${borders.borderColor};`);
    if (borders.borderBottom > 0) rowBorderStyle.push(`border-bottom: ${borders.borderBottom}px solid ${borders.borderColor};`);
    if (borders.borderLeft > 0) rowBorderStyle.push(`border-left: ${borders.borderLeft}px solid ${borders.borderColor};`);
    if (borders.borderRadius > 0) rowBorderStyle.push(`border-radius: ${borders.borderRadius}px;`);
    
    if (row.backgroundColor) {
        const { style } = getBackgroundProps(row.backgroundColor);
        rowBorderStyle.push(style);
    }
    
    const { bgcolorAttr: rowBgcolorAttr } = getBackgroundProps(row.backgroundColor);
    
    // Define rowPaddingStyle and rowTable to fix "Cannot find name" errors.
    const pt = row.paddingTop || 0;
    const pb = row.paddingBottom || 0;
    const rowPaddingStyle = `padding: ${pt}px 0 ${pb}px 0; ${rowBorderStyle.join(' ')}`;
    const rowTable = `<table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse: collapse; width: 100%;"><tbody><tr>${cellsHtml}</tr></tbody></table>`;

    return `<tr><td ${rowBgcolorAttr} style="${rowPaddingStyle}">${rowTable}</td></tr>`;
}


export function generateSignatureHtml(rows: RowItem[], maxWidth: number, tableProperties: TableProperties, customFonts: CustomFont[] = [], isEditable = false): string {
    const googleFontImports = customFonts
      .filter(f => f.source === 'google')
      .map(font => `@import url('${font.url}');`)
      .join('\n');
    const fontFaces = customFonts
      .filter(f => f.source === 'url')
      .map(font => {
          if (font.rawCss) return font.rawCss;
          return `@font-face { font-family: '${font.name}'; src: url('${font.url}'); }`;
      })
      .join('\n');

    // @import is only valid at the top of a stylesheet, so it can't go inside @media.
    const fontFaceBlock = fontFaces ? `@media screen {\n${fontFaces}\n}` : '';
    const fontStyleBlock = (googleFontImports || fontFaces)
        ? `<style type="text/css">\n${googleFontImports}\n${fontFaceBlock}\n</style>`
        : '';

    const editableBlock = isEditable ? `
<style type="text/css">
  [contenteditable="true"]:focus { outline: none; }
  a[contenteditable="true"] { pointer-events: none; cursor: text; }
</style>
<script>
  document.addEventListener('DOMContentLoaded', function() {
    var phoneLinks = document.querySelectorAll('a[data-editable-tel="true"]');
    phoneLinks.forEach(function(link) {
      link.addEventListener('input', function(e) {
        var newText = e.target.textContent || '';
        var cleanedNumber = newText.replace(/[^\\d+]/g, '');
        if (cleanedNumber) {
          e.target.href = 'tel:' + cleanedNumber;
        }
      });
    });
  });
</script>
    `.trim() : '';
    
    const tableRowsHtml = rows.map(row => generateRowHtml(row, isEditable)).join('');

    const maxWidthStyle = maxWidth > 0 ? `max-width: ${maxWidth}px; width: 100%;` : 'width: auto;';
    const mainTableBorderStyle = tableProperties.border > 0 ? `border: ${tableProperties.border}px solid #000;` : 'border: 0;';
    
    return `
${editableBlock}
${fontStyleBlock}
<table cellpadding="0" cellspacing="${tableProperties.cellSpacing}" border="0" style="border-collapse: collapse; ${maxWidthStyle} ${mainTableBorderStyle}">
  <tbody>
    ${tableRowsHtml}
  </tbody>
</table>
  `.trim();
}

export interface ResolveOptions {
    /** Leave out parts whose field is empty, e.g. no phone line for someone without a phone number. */
    pruneEmpty?: boolean;
}

export function resolveMappings(rows: RowItem[], data: Record<string, string>, options: ResolveOptions = {}): RowItem[] {
    const clonedRows: RowItem[] = JSON.parse(JSON.stringify(rows));
    const { pruneEmpty = false } = options;

    // An empty value is a real value (e.g. no mobile number), so only a missing field falls back to the template.
    const resolveValue = (value: any, mappingKey: string): string | null => {
        const column = value[mappingKey];
        if (column && data[column] !== undefined && data[column] !== null) {
            return String(data[column]);
        }
        return null;
    };
    const isBlank = (value: string | null) => value !== null && value.trim() === '';

    // Returns false when the item should be left out of the signature.
    const resolveItem = (item: SignatureItem): boolean => {
        switch (item.type) {
            case ComponentType.Row:
            case ComponentType.Container:
                return resolveStructure(item as RowItem);
            case ComponentType.Text: {
                // Text content may be HTML, so field values are escaped here to keep them plain text.
                const mappedContent = resolveValue(item, 'contentMapping');
                if (pruneEmpty && isBlank(mappedContent)) return false;
                item.content = mappedContent !== null ? escapeHtml(mappedContent) : item.content;
                item.link = resolveValue(item, 'linkMapping') ?? item.link;
                return true;
            }
            case ComponentType.Image: {
                const src = resolveValue(item, 'srcMapping');
                item.src = src ?? item.src;
                item.link = resolveValue(item, 'linkMapping') ?? item.link;
                if (pruneEmpty && !(item.src || '').trim()) return false;
                return true;
            }
            case ComponentType.Button: {
                const text = resolveValue(item, 'textMapping');
                if (pruneEmpty && isBlank(text)) return false;
                item.text = text ?? item.text;
                item.link = resolveValue(item, 'linkMapping') ?? item.link;
                return true;
            }
            case ComponentType.Socials:
            case ComponentType.Icons: {
                const links = (item.links as (SocialLink | IconLink)[]).filter(link => {
                    const url = resolveValue(link, 'urlMapping');
                    const text = resolveValue(link, 'textMapping');
                    const customIcon = link.iconType === 'custom' ? resolveValue(link, 'customIconUrlMapping') : null;
                    if (pruneEmpty && (isBlank(url) || isBlank(text) || isBlank(customIcon))) return false;
                    link.url = url ?? link.url;
                    link.text = text !== null ? escapeHtml(text) : link.text;
                    if (customIcon !== null) link.customIconUrl = customIcon;
                    return true;
                });
                (item as SocialsItem | IconsItem).links = links as any;
                return !(pruneEmpty && links.length === 0);
            }
            default:
                return true;
        }
    };

    // Resolves a row or container in place. Columns that end up empty are dropped, and so is a row with none left.
    const resolveStructure = (row: RowItem): boolean => {
        row.cells = row.cells.filter(cell => {
            const hadItems = cell.items.length > 0;
            cell.items = cell.items.filter(resolveItem);
            return !(pruneEmpty && hadItems && cell.items.length === 0);
        });
        return !(pruneEmpty && row.cells.length === 0);
    };

    return clonedRows.filter(resolveStructure);
}

export function generateBulkSignatureHtml(templateRows: RowItem[], csvData: Record<string, string>[], maxWidth: number, tableProperties: TableProperties, customFonts: CustomFont[], isEditable = false): string[] {
    return csvData.map(dataRow => {
        const resolvedRows = resolveMappings(templateRows, dataRow, { pruneEmpty: true });
        return generateSignatureHtml(resolvedRows, maxWidth, tableProperties, customFonts, isEditable);
    });
}
