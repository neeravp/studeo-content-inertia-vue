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

function measureSubtreeHeight(item: ContentListItemPayload): number {
    if (item.children.length === 0) {
        return 0;
    }

    return 1 + Math.max(...item.children.map(measureSubtreeHeight));
}

export function flattenListItems(
    items: ContentListItemPayload[],
    maxDepth = 5,
): FlatListItemNode[] {
    const clampedMaxDepth = Math.max(1, maxDepth);
    const result: FlatListItemNode[] = [];

    function walk(
        siblings: ContentListItemPayload[],
        depth: number,
        parentId: number | null,
        grandParentId: number | null,
    ): void {
        const siblingIds = siblings.map((entry) => entry.id);

        siblings.forEach((entry, index) => {
            const previousSiblingId = index > 0 ? siblings[index - 1].id : null;
            const subtreeHeight = measureSubtreeHeight(entry);
            const canIndent = previousSiblingId !== null && (depth + 1 + subtreeHeight) < clampedMaxDepth;

            result.push({
                item: entry,
                depth,
                parentId,
                grandParentId,
                siblingIds,
                index,
                canMoveUp: index > 0,
                canMoveDown: index < siblings.length - 1,
                canIndent,
                canOutdent: parentId !== null,
                previousSiblingId,
                subtreeHeight,
            });

            if (entry.children.length > 0) {
                walk(entry.children, depth + 1, entry.id, parentId);
            }
        });
    }

    walk(items, 0, null, null);

    return result;
}
