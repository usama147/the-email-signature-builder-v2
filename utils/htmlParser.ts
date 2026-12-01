
import { v4 as uuidv4 } from 'uuid';
import { RowItem, Cell, SignatureItem, ComponentType, TableProperties, TextItem, ImageItem, SocialsItem, IconsItem, SpacerItem, DividerItem, ButtonItem, SocialLink, IconLink, BorderProperties, SocialNetwork, ContactIconType, CustomFont } from '../types';
import { BuilderState } from '../BulkCreatorPage';

export class HtmlParsingError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "HtmlParsingError";
    }
}

const px = (value: string | null | undefined): number => (value ? parseInt(value, 10) || 0 : 0);

function parseBorders(styles: CSSStyleDeclaration): BorderProperties {
    return {
        borderTop: px(styles.borderTopWidth),
        borderRight: px(styles.borderRightWidth),
        borderBottom: px(styles.borderBottomWidth),
        borderLeft: px(styles.borderLeftWidth),
        borderColor: styles.borderTopColor || styles.borderColor || '#000000',
        borderRadius: px(styles.borderRadius),
    };
}

function parsePadding(styles: CSSStyleDeclaration) {
    return {
        paddingTop: px(styles.paddingTop),
        paddingRight: px(styles.paddingRight),
        paddingBottom: px(styles.paddingBottom),
        paddingLeft: px(styles.paddingLeft),
    };
}

function parseFont(styles: CSSStyleDeclaration) {
    return {
        fontFamily: styles.fontFamily?.split(',')[0].replace(/'|"/g, '').trim() || 'Arial',
        fontSize: px(styles.fontSize),
        fontWeight: styles.fontWeight || 'normal', // Use exact string or default to normal
        lineHeight: parseFloat(styles.lineHeight) || 1.4,
        color: styles.color || '#000000',
    }
}

const hasBorder = (b: BorderProperties) => b.borderTop > 0 || b.borderRight > 0 || b.borderBottom > 0 || b.borderLeft > 0 || b.borderRadius > 0;

// Prefers the bgcolor attribute for solid colors (it keeps the original hex value) and the style for gradients.
function parseBackground(el: HTMLElement): string {
    const image = el.style.backgroundImage;
    if (image && image !== 'none') return image;
    return el.getAttribute('bgcolor') || el.style.backgroundColor || '';
}

// Extract row parsing logic to be reusable.
// The generator puts a row's padding, borders and background on the wrapper <td> around the row table.
function parseRow(rowTable: HTMLTableElement, rowWrapper: HTMLTableCellElement, type: ComponentType.Row | ComponentType.Container = ComponentType.Row): RowItem {
    const rowTableStyles = rowTable.style;
    const rowWrapperStyles = rowWrapper.style;
    const wrapperBorders = parseBorders(rowWrapperStyles);

    const newRow: RowItem = {
        id: uuidv4(),
        type: type as ComponentType.Row,
        displayName: type === ComponentType.Container ? 'Container' : 'Row',
        cells: [],
        // Older exports put the borders on the row table itself.
        borders: hasBorder(wrapperBorders) ? wrapperBorders : parseBorders(rowTableStyles),
        paddingTop: px(rowWrapperStyles.paddingTop),
        paddingBottom: px(rowWrapperStyles.paddingBottom),
        backgroundColor: parseBackground(rowWrapper) || rowTableStyles.background || rowTableStyles.backgroundImage || rowTableStyles.backgroundColor || '',
    };

    const cellTds = Array.from(rowTable.querySelectorAll(':scope > tbody > tr > td'));
    cellTds.forEach((cellTd, index) => {
        const cellStyles = (cellTd as HTMLElement).style;
        
        const newCell: Cell = {
            id: uuidv4(),
            type: 'cell',
            displayName: `Column ${index + 1}`,
            items: [],
            width: px(cellTd.getAttribute('width') || cellStyles.width),
            height: px(cellTd.getAttribute('height') || cellStyles.height) || undefined,
            vAlign: (cellTd.getAttribute('valign') as Cell['vAlign']) || 'top',
            hAlign: 'left',
            direction: 'column', // default, detecting row direction needs check on inner structure
            alignItems: 'flex-start', // default
            justifyContent: 'flex-start', // default
            borders: parseBorders(cellStyles),
            ...parsePadding(cellStyles),
            backgroundColor: cellStyles.background || cellStyles.backgroundImage || cellStyles.backgroundColor || '',
        };

        const componentTable = cellTd.querySelector('table');
        // If there's no inner table, or it doesn't have rows, it's an empty cell
        if (!componentTable || !componentTable.querySelector('tbody')) {
             newRow.cells.push(newCell);
             return;
        }

        const componentTrs = Array.from(componentTable.querySelectorAll(':scope > tbody > tr'));
        
        // Detect layout direction:
        // If 1 TR and multiple TDs -> Horizontal ('row')
        // If multiple TRs -> Vertical ('column')
        if (componentTrs.length === 1 && componentTrs[0].querySelectorAll(':scope > td').length > 1) {
            newCell.direction = 'row';
            const tds = Array.from(componentTrs[0].querySelectorAll(':scope > td'));
            tds.forEach(compTd => {
                 const component = parseComponent(compTd as HTMLTableCellElement);
                 if (component) newCell.items.push(component);
            });
            // Try to detect justifyContent for row
            if (componentTable.style.justifyContent) {
                 newCell.justifyContent = componentTable.style.justifyContent as any;
            }
        } else {
            newCell.direction = 'column';
            let commonHAlign: Cell['hAlign'] | null = null;
            componentTrs.forEach(compTr => {
                const compTd = compTr.firstElementChild as HTMLTableCellElement;
                if (!compTd) return;
                
                const component = parseComponent(compTd);
                if (component) {
                    newCell.items.push(component);
                    const align = compTd.getAttribute('align') as Cell['hAlign'];
                    if (align && !commonHAlign) {
                         commonHAlign = align;
                    }
                }
            });
            newCell.hAlign = commonHAlign || 'left';
            
            // Map commonHAlign back to alignItems/justifyContent if possible
            if (commonHAlign === 'center') newCell.alignItems = 'center';
            if (commonHAlign === 'right') newCell.alignItems = 'flex-end';
        }
        
        newRow.cells.push(newCell);
    });
    return newRow;
}


type Padding = ReturnType<typeof parsePadding>;

// Generator output: <table><tr><td (background)><a>text</a></td></tr></table>
function parseButton(element: HTMLTableCellElement, padding: Padding): ButtonItem | null {
    const buttonTd = element.querySelector('table td') as HTMLTableCellElement | null;
    const anchor = buttonTd?.querySelector('a');
    if (!buttonTd || !anchor) return null;

    const href = anchor.getAttribute('href') || '';
    const isTel = href.startsWith('tel:');
    const font = parseFont(anchor.style);
    return {
        id: uuidv4(),
        type: ComponentType.Button,
        displayName: 'Button',
        text: (anchor.textContent || '').trim(),
        link: isTel ? href.substring(4) : href,
        formatLinkAsTel: isTel,
        backgroundColor: parseBackground(buttonTd) || '#007bff',
        textColor: anchor.style.color || '#ffffff',
        fontFamily: font.fontFamily,
        fontSize: font.fontSize || 14,
        fontWeight: font.fontWeight,
        borderRadius: px(buttonTd.style.borderRadius),
        ...padding,
    };
}

// Generator output: <div data-layout data-gap data-icon-color> followed by one <a data-key> (icon only)
// or <table data-key> (icon + label) per link.
function parseIconList(element: HTMLTableCellElement, type: ComponentType.Socials | ComponentType.Icons, padding: Padding): SocialsItem | IconsItem | null {
    const wrapper = element.querySelector(':scope > div') as HTMLElement | null;
    if (!wrapper) return null;

    const gap = wrapper.dataset.gap !== undefined ? px(wrapper.dataset.gap) : 8;
    const entries = Array.from(wrapper.children) as HTMLElement[];
    let labelSettings: Partial<SocialsItem> = {};

    const links = entries.map((entry, index) => {
        const anchor = (entry.tagName === 'A' ? entry : entry.querySelector('a')) as HTMLAnchorElement | null;
        const href = anchor?.getAttribute('href') || '';
        const isTel = href.startsWith('tel:');
        const icon = entry.querySelector('svg, img');
        // Built-in icons are <img> tags too (PNGs from api/icon.ts), so rely on the marker when it's there.
        const isCustom = entry.dataset.iconSource
            ? entry.dataset.iconSource === 'custom'
            : icon?.tagName.toLowerCase() === 'img';
        const labelTd = entry.tagName === 'TABLE' ? (entry.querySelectorAll('td')[1] as HTMLTableCellElement | undefined) : undefined;

        if (labelTd && labelSettings.labelFontFamily === undefined) {
            const font = parseFont(labelTd.style);
            labelSettings = {
                labelFontFamily: font.fontFamily,
                labelFontSize: font.fontSize || 12,
                labelFontWeight: font.fontWeight,
                labelColor: labelTd.style.color || '#333333',
                labelGap: px(labelTd.style.paddingLeft),
            };
        }

        // The generator adds the item gap after every link but the last, unless a custom spacing overrides it.
        const trailingGap = index < entries.length - 1 ? gap : 0;
        const marginRight = px(entry.style.marginRight);
        const marginBottom = px(entry.style.marginBottom);
        const key = entry.dataset.key || 'website';

        return {
            id: uuidv4(),
            ...(type === ComponentType.Socials ? { network: key as SocialNetwork } : { icon: key as ContactIconType }),
            url: isTel ? href.substring(4) : href,
            formatLinkAsTel: isTel,
            text: labelTd?.querySelector('a')?.innerHTML.trim() || '',
            iconType: isCustom ? 'custom' : 'prebuilt',
            customIconUrl: isCustom ? icon?.getAttribute('src') || '' : undefined,
            width: px(icon?.getAttribute('width')) || 24,
            height: px(icon?.getAttribute('height')) || 24,
            spacingLeft: px(entry.style.marginLeft),
            spacingRight: marginRight === trailingGap ? 0 : marginRight,
            spacingBottom: marginBottom === trailingGap ? 0 : marginBottom,
            verticalOffset: px(entry.style.top),
        } as SocialLink & IconLink;
    });

    return {
        id: uuidv4(),
        type,
        displayName: type === ComponentType.Socials ? 'Social Icons' : 'Contact Icons',
        links,
        iconColor: wrapper.dataset.iconColor || '#555555',
        layout: wrapper.dataset.layout === 'vertical' ? 'vertical' : 'horizontal',
        gap,
        labelFontFamily: 'Arial',
        labelFontSize: 12,
        labelFontWeight: 'normal',
        labelColor: '#333333',
        labelGap: 8,
        ...labelSettings,
        ...padding,
    } as SocialsItem | IconsItem;
}

function parseComponent(element: HTMLTableCellElement): SignatureItem | null {
    const wrapperStyles = element.style;
    const commonPadding = parsePadding(wrapperStyles);

    // HTML from this app's generator marks each component cell with data-type, so use it when present.
    // The heuristics below remain for older or hand-written HTML.
    const markedType = element.getAttribute('data-type');
    if (markedType === ComponentType.Row || markedType === ComponentType.Container) {
        const rowWrapper = element.querySelector(':scope > table > tbody > tr > td') as HTMLTableCellElement | null;
        const rowTable = rowWrapper?.querySelector(':scope > table') as HTMLTableElement | null;
        if (rowWrapper && rowTable) {
            return { ...parseRow(rowTable, rowWrapper, markedType), paddingLeft: commonPadding.paddingLeft, paddingRight: commonPadding.paddingRight };
        }
    }
    if (markedType === ComponentType.Button) {
        const button = parseButton(element, commonPadding);
        if (button) return button;
    }
    if (markedType === ComponentType.Socials || markedType === ComponentType.Icons) {
        const iconList = parseIconList(element, markedType, commonPadding);
        if (iconList) return iconList;
    }

    // Check if this TD contains a Nested Row (Table)
    const nestedTable = element.querySelector('table');
    if (nestedTable) {
        const isDivider = nestedTable.querySelector('td[bgcolor]') && !nestedTable.textContent?.trim();
        const isSocials = !!nestedTable.querySelector('a > img') || !!nestedTable.querySelector('svg');

        if (!isDivider && !isSocials) {
            try {
                return parseRow(nestedTable, element);
            } catch (e) {
                // Fallback
            }
        }
    }

    const content = element.firstElementChild as HTMLElement;
    if (!content) return null;

    const inlineStyles = content.style;
    const hasVisibleText = content.textContent?.trim() !== '';

    if (hasVisibleText) {
        if (content.tagName === 'A' && (inlineStyles.backgroundColor || inlineStyles.background)) {
            const link = content as HTMLAnchorElement;
            return {
                id: uuidv4(),
                type: ComponentType.Button,
                displayName: 'Button',
                text: link.innerText,
                link: link.href.startsWith('tel:') ? link.href.substring(4) : link.href,
                formatLinkAsTel: link.href.startsWith('tel:'),
                backgroundColor: inlineStyles.background || inlineStyles.backgroundImage || inlineStyles.backgroundColor,
                textColor: inlineStyles.color,
                ...parseFont(inlineStyles),
                borderRadius: px(inlineStyles.borderRadius),
                ...commonPadding,
            } as ButtonItem;
        }

        if (content.tagName === 'DIV' || content.tagName === 'A') {
            const linkElement = content.closest('a');
            return {
                id: uuidv4(),
                type: ComponentType.Text,
                displayName: 'Text Block',
                content: content.innerHTML,
                link: linkElement ? (linkElement.href.startsWith('tel:') ? linkElement.href.substring(4) : linkElement.href) : '',
                formatLinkAsTel: !!(linkElement?.href.startsWith('tel:')),
                ...parseFont(inlineStyles),
                ...commonPadding,
            } as TextItem;
        }
    }

    if (content.tagName === 'DIV' && content.querySelector('a > img')) {
        const links: SocialLink[] = [];
        const socialLinks = content.querySelectorAll('a');
        let isSocialBar = false;
        let isVertical = false;
        let detectedLabelGap: number | undefined = undefined;
        
        socialLinks.forEach(a => {
            const socialImg = a.querySelector('img');
            if (socialImg) {
                isSocialBar = true;
                const linkStyles = (a as HTMLElement).style;
                let labelText = '';
                // Try to find text label next to icon (inside same A or sibling?)
                // Current generator structure: A -> (Table -> TR -> TD(Icon), TD(Text)) OR A -> Icon
                // If text is present, it's typically inside a span or div
                const textContainer = a.querySelector('span') || a.querySelector('div');
                if (textContainer) {
                    labelText = textContainer.innerHTML; // Capture HTML for WYSIWYG
                    const containerStyles = textContainer.style;
                    if (containerStyles.paddingLeft) {
                         detectedLabelGap = px(containerStyles.paddingLeft);
                    }
                } else if (a.innerText.trim()) {
                    // Fallback if no container but text exists
                     labelText = a.innerText.trim();
                }

                if (linkStyles.display === 'block' || linkStyles.marginBottom) {
                    isVertical = true;
                }

                links.push({
                    id: uuidv4(),
                    url: a.href,
                    formatLinkAsTel: a.href.startsWith('tel:'),
                    iconType: 'custom',
                    customIconUrl: socialImg.src,
                    width: px(socialImg.getAttribute('width')),
                    height: px(socialImg.getAttribute('height')),
                    network: 'website',
                    text: labelText,
                    spacingLeft: px(linkStyles.marginLeft),
                    spacingRight: px(linkStyles.marginRight),
                    spacingBottom: px(linkStyles.marginBottom),
                    verticalOffset: px(linkStyles.top),
                });
            }
        });

        if (isSocialBar) {
            return {
                id: uuidv4(),
                type: ComponentType.Socials,
                displayName: 'Social Icons',
                links,
                iconColor: '#555555',
                layout: isVertical ? 'vertical' : 'horizontal',
                labelGap: detectedLabelGap,
                ...commonPadding,
            } as SocialsItem;
        }
    }
    
    const img = (content.querySelector('img') || (content.tagName === 'IMG' ? content : null)) as HTMLImageElement | null;
    if (img) {
        const link = content.tagName === 'A' ? (content as HTMLAnchorElement) : null;
        return {
            id: uuidv4(),
            type: ComponentType.Image,
            displayName: 'Image',
            src: img.getAttribute('src') || '',
            alt: img.getAttribute('alt') || '',
            width: px(img.getAttribute('width') || img.style.width),
            link: link ? (link.href.startsWith('tel:') ? link.href.substring(4) : link.href) : '',
            formatLinkAsTel: !!(link?.href.startsWith('tel:')),
            ...commonPadding,
        } as ImageItem;
    }

    if (content.tagName === 'DIV' && (inlineStyles.backgroundColor || inlineStyles.background) && px(inlineStyles.height) > 0) {
        const widthStr = inlineStyles.width || '100%';
        const width = parseFloat(widthStr) || 100;
        const widthUnit = widthStr.includes('px') ? 'px' : '%';
        
        return {
            id: uuidv4(),
            type: ComponentType.Divider,
            displayName: 'Divider',
            height: px(inlineStyles.height),
            width,
            widthUnit,
            color: inlineStyles.background || inlineStyles.backgroundImage || inlineStyles.backgroundColor,
            ...commonPadding,
        } as DividerItem;
    }
    
    // Check for Table divider (Outlook fix structure)
    if (content.tagName === 'TABLE') {
        const td = content.querySelector('td') as HTMLTableCellElement | null;
        if (td && (td.style.backgroundColor || td.style.background) && px(td.style.height) > 0) {
            const widthStr = (content as HTMLTableElement).style.width || '100%';
            const width = parseFloat(widthStr) || 100;
            const widthUnit = widthStr.includes('px') ? 'px' : '%';
            return {
                id: uuidv4(),
                type: ComponentType.Divider,
                displayName: 'Divider',
                height: px(td.style.height),
                width,
                widthUnit,
                color: td.style.background || td.style.backgroundImage || td.style.backgroundColor,
                ...commonPadding,
            } as DividerItem;
        }
    }
    
    if (content.tagName === 'DIV' && px(inlineStyles.height) > 0) {
        return {
            id: uuidv4(),
            type: ComponentType.Spacer,
            displayName: 'Spacer',
            height: px(inlineStyles.height),
            ...commonPadding,
        } as SpacerItem;
    }

    return null;
}

export function parseHtmlToState(html: string): { builderState: BuilderState, customFonts: CustomFont[] } {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const customFonts: CustomFont[] = [];

    // Extract fonts
    const styleTags = doc.querySelectorAll('style');
    styleTags.forEach(style => {
        const css = style.innerHTML;
        
        // Check for imports
        const importMatches = css.match(/@import url\(['"](.+?)['"]\);/g);
        if (importMatches) {
            importMatches.forEach(match => {
                const urlMatch = match.match(/@import url\(['"](.+?)['"]\);/);
                if (urlMatch && urlMatch[1]) {
                    const url = urlMatch[1];
                    let name = 'Unknown';
                    if (url.includes('family=')) {
                         const nameMatch = url.match(/family=([^&:]+)/);
                         if (nameMatch) {
                             name = nameMatch[1].replace(/\+/g, ' ');
                         }
                    }
                    customFonts.push({ name, url, source: 'google' });
                }
            });
        }
        
        // Check for font-face
        const fontFaceRegex = /@font-face\s*{[^}]+}/g;
        const fontFaces = css.match(fontFaceRegex);
        if (fontFaces) {
             fontFaces.forEach(block => {
                 const familyMatch = block.match(/font-family:\s*['"]?([^;'"]+)['"]?/);
                 const srcMatch = block.match(/src:\s*url\(['"]?([^)'"]+)['"]?\)/);
                 if (familyMatch && srcMatch) {
                     customFonts.push({
                         name: familyMatch[1],
                         url: srcMatch[1],
                         source: 'url',
                         rawCss: block
                     });
                 }
             });
        }
    });

    const mainTable = (doc.querySelector('body > table') || doc.querySelector('table')) as HTMLTableElement | null;
    if (!mainTable) {
        throw new HtmlParsingError("No table found in signature HTML.");
    }

    const mainTableStyles = mainTable.style;
    
    // Extract max width
    let maxWidth = 600; // default
    if (mainTableStyles.maxWidth) {
        maxWidth = parseInt(mainTableStyles.maxWidth, 10) || 600;
    } else if (mainTable.width) {
         maxWidth = parseInt(mainTable.width, 10) || 600;
    }

    // Extract table properties
    const tableProperties: TableProperties = {
        border: 0,
        cellSpacing: parseInt(mainTable.getAttribute('cellspacing') || '0', 10) || 0
    };
    
    if (mainTableStyles.borderWidth) {
        tableProperties.border = parseInt(mainTableStyles.borderWidth, 10) || 0;
    } else if (mainTable.getAttribute('border')) {
        tableProperties.border = parseInt(mainTable.getAttribute('border') || '0', 10) || 0;
    }

    const rows: RowItem[] = [];
    const mainTrs = Array.from(mainTable.querySelectorAll(':scope > tbody > tr'));

    mainTrs.forEach(tr => {
        const wrappingTd = tr.querySelector(':scope > td') as HTMLTableCellElement | null;
        if (!wrappingTd) return;
        
        const rowTable = wrappingTd.querySelector(':scope > table');
        if (rowTable) {
            // parseRow reads background, borders and padding from the wrapper TD.
            const rowItem = parseRow(rowTable as HTMLTableElement, wrappingTd);

            rows.push(rowItem);
        }
    });

    return {
        builderState: {
            rows,
            maxWidth,
            tableProperties
        },
        customFonts
    };
}
