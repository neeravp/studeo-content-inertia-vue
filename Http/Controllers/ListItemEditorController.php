<?php

declare(strict_types=1);

namespace Studeo\ContentInertiaVue\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Studeo\Content\Actions\CreateListItemAction;
use Studeo\Content\Actions\DeleteListItemAction;
use Studeo\Content\Actions\ReorderListItemsAction;
use Studeo\Content\Actions\UpdateListItemAction;
use Studeo\Content\Http\ActorContext;
use Studeo\Content\Http\HttpCapabilitiesResolver;
use Studeo\Content\Http\Requests\ReorderListItemsRequest;
use Studeo\Content\Http\Requests\StoreListItemRequest;
use Studeo\Content\Http\Requests\UpdateListItemRequest;
use Studeo\Content\Services\ContentMutationGuard;
use Studeo\ContentInertiaVue\Support\DraftTargetGuard;
use Studeo\ContentInertiaVue\Support\EditorPayloadBuilder;

/**
 * Handles list item CRUD, hierarchy reparenting, and reordering editor endpoints via core Actions.
 */
final class ListItemEditorController
{
    public function store(
        StoreListItemRequest $request,
        int $block,
        DraftTargetGuard $drafts,
        HttpCapabilitiesResolver $capabilities,
        ContentMutationGuard $guard,
        CreateListItemAction $action,
        ActorContext $actorContext,
        EditorPayloadBuilder $payloads,
    ): JsonResponse {
        $actorId = $actorContext->requireId();
        $listBlock = $drafts->requireDraftListBlock($block);
        $documentId = $guard->documentIdForBlock($block);
        $action($listBlock, $request->toInput(), $actorId, $capabilities->forListBlock($listBlock));

        return new JsonResponse($payloads->refreshEnvelopeForDocumentId($documentId, $actorId), 201);
    }

    public function update(
        UpdateListItemRequest $request,
        int $listItem,
        DraftTargetGuard $drafts,
        HttpCapabilitiesResolver $capabilities,
        ContentMutationGuard $guard,
        UpdateListItemAction $action,
        ActorContext $actorContext,
        EditorPayloadBuilder $payloads,
    ): JsonResponse {
        $actorId = $actorContext->requireId();
        $model = $drafts->requireDraftListItem($listItem);
        $documentId = $guard->documentIdForBlock($guard->blockIdForListBlock($model->list_block_id));
        $action($model, $request->toInput(), $actorId, $capabilities->forListItem($model));

        return new JsonResponse($payloads->refreshEnvelopeForDocumentId($documentId, $actorId));
    }

    public function reorder(
        ReorderListItemsRequest $request,
        int $block,
        DraftTargetGuard $drafts,
        HttpCapabilitiesResolver $capabilities,
        ContentMutationGuard $guard,
        ReorderListItemsAction $action,
        ActorContext $actorContext,
        EditorPayloadBuilder $payloads,
    ): JsonResponse {
        $actorId = $actorContext->requireId();
        $listBlock = $drafts->requireDraftListBlock($block);
        $documentId = $guard->documentIdForBlock($block);
        $action($listBlock, $request->toInput(), $actorId, $capabilities->forListBlock($listBlock));

        return new JsonResponse($payloads->refreshEnvelopeForDocumentId($documentId, $actorId));
    }

    public function destroy(
        int $listItem,
        DraftTargetGuard $drafts,
        HttpCapabilitiesResolver $capabilities,
        ContentMutationGuard $guard,
        DeleteListItemAction $action,
        ActorContext $actorContext,
        EditorPayloadBuilder $payloads,
    ): JsonResponse {
        $actorId = $actorContext->requireId();
        $model = $drafts->requireDraftListItem($listItem);
        $documentId = $guard->documentIdForBlock($guard->blockIdForListBlock($model->list_block_id));
        $action($model, $actorId, $capabilities->forListItem($model));

        return new JsonResponse($payloads->refreshEnvelopeForDocumentId($documentId, $actorId));
    }
}
