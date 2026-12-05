import type { ContentListItemPayload } from '../types';
export interface FlatListItemNode {
    item: ContentListItemPayload;
    depth: number;
    parentId: number | null;
    grandParentId: number | null;
    siblingIds: number[];
    index: number;
    canMoveUp: boolean;
    canMoveDown: boolean;
    canIndent: boolean;
    canOutdent: boolean;
    previousSiblingId: number | null;
    subtreeHeight: number;
}
export declare function flattenListItems(items: ContentListItemPayload[], maxDepth?: number): FlatListItemNode[];
