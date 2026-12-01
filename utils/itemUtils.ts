
import { RowItem, Cell, SignatureItem, SelectableItem, ComponentType, ContainerItem } from "../types";
import { arrayMove } from "@dnd-kit/sortable";
import { v4 as uuidv4 } from "uuid";
import { createNewItem } from "./itemFactory";

/**
 * Recursively find an item by ID within a list of RowItems (or nested items).
 */
export function findItem(rows: RowItem[], id: string): SelectableItem | null {
  if (!id) return null;
  
  for (const row of rows) {
    if (row.id === id) return row;
    
    // Check cells in the row
    for (const cell of row.cells) {
      if (cell.id === id) return cell;
      
      // Check items in the cell
      for (const item of cell.items) {
        if (item.id === id) return item;
        
        // Recursive check for nested containers (Row/Container)
        if (item.type === ComponentType.Row || item.type === ComponentType.Container) {
            const nestedRow = item as RowItem; // Container is structurally same as RowItem
            // We use a helper to check inside this nested row structure
            const result = findItemInStructure(nestedRow, id);
            if (result) return result;
        }
      }
    }
  }
  return null;
}

function findItemInStructure(row: RowItem, id: string): SelectableItem | null {
    if (row.id === id) return row;
    
    for (const cell of row.cells) {
        if (cell.id === id) return cell;
        
        for (const item of cell.items) {
            if (item.id === id) return item;
            
            if (item.type === ComponentType.Row || item.type === ComponentType.Container) {
                 const result = findItemInStructure(item as RowItem, id);
                 if (result) return result;
            }
        }
    }
    return null;
}

/**
 * Finds the immediate Sortable container ID for a given item ID.
 * - If item is a Row at root, returns 'root'.
 * - If item is inside a Cell, returns the Cell ID.
 * - Handles arbitrary nesting depth.
 */
export function findContainerId(rows: RowItem[], id: string): string | null {
    // 1. Check if it's a root row
    if (rows.some(r => r.id === id)) return 'root';

    // 2. Recursive search
    let foundContainer: string | null = null;

    const traverse = (items: SignatureItem[], containerId: string) => {
        if (foundContainer) return;

        for (const item of items) {
            if (item.id === id) {
                foundContainer = containerId;
                return;
            }
            
            // If item is a container itself (Row/Container), traverse its cells
            if (item.type === ComponentType.Row || item.type === ComponentType.Container) {
                const nestedRow = item as RowItem;
                for (const cell of nestedRow.cells) {
                    if (cell.id === id) {
                        foundContainer = nestedRow.id; // The cell is inside this row/container
                        return;
                    }
                    // Recursively check inside the cell. The cell IS the container for its items.
                    traverse(cell.items, cell.id);
                }
            }
        }
    };

    // Start traversal from root rows
    for (const row of rows) {
        for (const cell of row.cells) {
            if (cell.id === id) return row.id; // Cell is directly inside a root row
            traverse(cell.items, cell.id);
        }
    }

    return foundContainer;
}

/**
 * Recursively removes an item by ID from the tree.
 */
export function removeItem(rows: RowItem[], id: string): [RowItem[], SelectableItem | null] {
    let foundItem: SelectableItem | null = null;
    
    const remove = (currentRows: RowItem[]): RowItem[] => {
        return currentRows.map(row => {
            if (row.id === id) {
                foundItem = row;
                return null;
            }

            const newCells = row.cells.map(cell => {
                if (cell.id === id) {
                    foundItem = cell;
                    return null; // Cell removal usually handled by logic in PropertiesPanel, but supported here
                }
                
                const newItems = cell.items.map(item => {
                    if (item.id === id) {
                        foundItem = item;
                        return null;
                    }
                    
                    if (item.type === ComponentType.Row || item.type === ComponentType.Container) {
                        const [updatedNestedRows, nestedFound] = removeItem([item as RowItem], id);
                        if (nestedFound) {
                            foundItem = nestedFound;
                            return updatedNestedRows.length > 0 ? updatedNestedRows[0] : null; 
                        }
                        return item;
                    }
                    return item;
                }).filter((i): i is SignatureItem => i !== null);

                return { ...cell, items: newItems };
            }).filter((c): c is Cell => c !== null);

            return { ...row, cells: newCells };
        }).filter((r): r is RowItem => r !== null);
    };

    const newRows = remove(rows);
    return [newRows, foundItem];
}

/**
 * Recursively inserts an item into the tree.
 * - If `overId` is 'root', inserts at top level.
 * - If `overId` is a Cell ID, inserts into that Cell.
 * - If `overId` is an Item ID, inserts adjacent to that Item.
 */
export function insertItem(rows: RowItem[], itemToInsert: SelectableItem, overId: string): RowItem[] {
    const item = itemToInsert as SignatureItem;
    
    // 1. Insert at Root Level
    if (overId === 'root') {
        if (item.type === ComponentType.Row || item.type === ComponentType.Container) {
             return [...rows, item as RowItem];
        }
        // If strict, we might restrict non-rows at root, but for now we allow wrapping them or they might just fail to render
        // Actually, the Canvas usually expects Rows at root.
        // We'll wrap it in a default Row for safety if it's not a Row/Container
        // But let's assume the caller knows what they are doing or the Canvas handles it.
        // For 'SignatureBuilder', root items are Rows.
        return rows; 
    }
    
    // 2. Recursive Insertion
    const insert = (currentRows: RowItem[]): RowItem[] => {
        return currentRows.map(row => {
            // Check if we are inserting next to this row (if overId is a rowId)
            // This is usually handled by `arrayMove` in the sorting logic, 
            // but for new insertions:
            if (row.id === overId) {
                // Return generic logic? Map cannot return array. 
                // We handle adjacency insertion at the *parent* level usually.
                // But for `insertItem` utility called from dragEnd, we often look inside.
            }

            const newCells = row.cells.map(cell => {
                // Case A: Dropped directly onto a Cell (e.g. empty cell)
                if (cell.id === overId) {
                    return { ...cell, items: [...cell.items, item] };
                }

                // Case B: Dropped onto an item inside this cell
                const index = cell.items.findIndex(i => i.id === overId);
                if (index !== -1) {
                    const newItems = [...cell.items];
                    newItems.splice(index + 1, 0, item); // Insert after
                    return { ...cell, items: newItems };
                }
                
                // Case C: Recurse into nested rows/containers
                const newItems = cell.items.map(i => {
                    if (i.type === ComponentType.Row || i.type === ComponentType.Container) {
                        const updatedRows = insert([i as RowItem]);
                        return updatedRows[0];
                    }
                    return i;
                });
                
                return { ...cell, items: newItems };
            });

            return { ...row, cells: newCells };
        });
    };

    // If overId is a top-level row, we need to insert *after* it in the main array
    const overRowIndex = rows.findIndex(r => r.id === overId);
    if (overRowIndex > -1) {
        const newRows = [...rows];
        // Ensure we only insert Row/Container types at root for consistency
        if (item.type === ComponentType.Row || item.type === ComponentType.Container) {
             newRows.splice(overRowIndex + 1, 0, item as RowItem);
        }
        return newRows;
    }

    return insert(rows);
}

/**
 * Recursively update an item properties
 */
export function updateItem(rows: RowItem[], id: string, updates: Partial<SelectableItem>): RowItem[] {
  return rows.map(row => {
    if (row.id === id) {
      return { ...row, ...updates } as RowItem;
    }
    return {
      ...row,
      cells: row.cells.map(cell => {
        if (cell.id === id) {
          return { ...cell, ...updates } as Cell;
        }
        return {
          ...cell,
          items: cell.items.map(item => {
            if (item.id === id) {
              return { ...item, ...updates } as SignatureItem;
            }
            if (item.type === ComponentType.Row || item.type === ComponentType.Container) {
                const updatedRows = updateItem([item as RowItem], id, updates);
                return updatedRows[0];
            }
            return item;
          }),
        };
      }),
    };
  });
}

type ListKind = 'root' | 'cells' | 'items';

/** Rebuilds the tree, letting `fn` rewrite every list in it: the root rows, each row's columns and each column's items. */
function transformLists(rows: RowItem[], fn: (list: any[], kind: ListKind) => any[]): RowItem[] {
    const visitRow = (row: RowItem): RowItem => ({ ...row, cells: fn(row.cells.map(visitCell), 'cells') });
    const visitCell = (cell: Cell): Cell => ({
        ...cell,
        items: fn(
            cell.items.map(item =>
                item.type === ComponentType.Row || item.type === ComponentType.Container ? visitRow(item as RowItem) : item
            ),
            'items'
        ),
    });
    return fn(rows.map(visitRow), 'root');
}

/** Moves an item one place up (-1) or down (1) among its siblings. */
export function moveItem(rows: RowItem[], id: string, delta: -1 | 1): RowItem[] {
    return transformLists(rows, list => {
        const index = list.findIndex(entry => entry.id === id);
        if (index === -1) return list;
        const target = index + delta;
        if (target < 0 || target >= list.length) return list;
        return arrayMove(list, index, target);
    });
}

/** Where an item sits among its siblings, so the UI can disable "move up" on the first one. */
export function siblingPosition(rows: RowItem[], id: string): { index: number; count: number } | null {
    let found: { index: number; count: number } | null = null;
    transformLists(rows, list => {
        const index = list.findIndex(entry => entry.id === id);
        if (index !== -1) found = { index, count: list.length };
        return list;
    });
    return found;
}

/** A deep copy with fresh ids everywhere, so the copy can be edited on its own. */
export function cloneWithNewIds<T extends SelectableItem>(item: T): T {
    const copy = JSON.parse(JSON.stringify(item));
    const reassign = (node: any) => {
        if (!node || typeof node !== 'object') return;
        if (typeof node.id === 'string') node.id = uuidv4();
        if (Array.isArray(node.cells)) node.cells.forEach(reassign);
        if (Array.isArray(node.items)) node.items.forEach(reassign);
        if (Array.isArray(node.links)) node.links.forEach(reassign);
    };
    reassign(copy);
    return copy;
}

/** Puts a copy right after the original. Returns the new tree and the copy's id. */
export function duplicateItem(rows: RowItem[], id: string): [RowItem[], string | null] {
    let newId: string | null = null;
    const next = transformLists(rows, list => {
        const index = list.findIndex(entry => entry.id === id);
        if (index === -1) return list;
        const copy = cloneWithNewIds(list[index]);
        newId = copy.id;
        const result = [...list];
        result.splice(index + 1, 0, copy);
        return result;
    });
    return [next, newId];
}

const isStructural = (item: SelectableItem) => item.type === ComponentType.Row || item.type === ComponentType.Container;

/** Wraps a loose item in a one-column group, since only rows and groups can sit at the top level. */
export function wrapInContainer(item: SignatureItem): ContainerItem {
    const container = createNewItem(ComponentType.Container) as ContainerItem;
    container.cells[0].items = [item];
    return container;
}

/**
 * Adds a new item where a click on "Add" should put it: under the selected item, inside the selected
 * column, or at the end of the signature when nothing is selected.
 */
export function addItemNear(rows: RowItem[], newItem: SignatureItem, selectedId: string | null): RowItem[] {
    if (rows.length === 0) {
        return [isStructural(newItem) ? (newItem as RowItem) : (wrapInContainer(newItem) as unknown as RowItem)];
    }
    const selected = selectedId ? findItem(rows, selectedId) : null;
    if (selected) {
        if (selected.type === 'cell') {
            return insertItem(rows, newItem, selected.id);
        }
        if (isStructural(selected)) {
            if (isStructural(newItem)) {
                // After the selected row (or group), at the same level.
                const placed = insertItem(rows, newItem, selected.id);
                if (findItem(placed, newItem.id)) return placed;
            }
            // Content goes inside the selected row, at the end of its last column.
            const row = selected as RowItem;
            const lastCell = row.cells[row.cells.length - 1];
            if (lastCell) return insertItem(rows, newItem, lastCell.id);
        } else {
            const placed = insertItem(rows, newItem, selected.id);
            if (findItem(placed, newItem.id)) return placed;
        }
    }
    if (isStructural(newItem)) return [...rows, newItem as RowItem];
    const lastRow = rows[rows.length - 1];
    const lastCell = lastRow.cells[lastRow.cells.length - 1];
    if (lastCell) return insertItem(rows, newItem, lastCell.id);
    return [...rows, wrapInContainer(newItem) as unknown as RowItem];
}

/** The chain from a top-level row down to the item, e.g. [row, column, text]. Empty if not found. */
export function findPath(rows: RowItem[], id: string): SelectableItem[] {
    const walkRow = (row: RowItem, trail: SelectableItem[]): SelectableItem[] | null => {
        const here = [...trail, row];
        if (row.id === id) return here;
        for (const cell of row.cells) {
            const atCell = [...here, cell];
            if (cell.id === id) return atCell;
            for (const item of cell.items) {
                if (item.type === ComponentType.Row || item.type === ComponentType.Container) {
                    const found = walkRow(item as RowItem, atCell);
                    if (found) return found;
                } else if (item.id === id) {
                    return [...atCell, item];
                }
            }
        }
        return null;
    };
    for (const row of rows) {
        const found = walkRow(row, []);
        if (found) return found;
    }
    return [];
}
