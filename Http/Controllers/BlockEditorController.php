<?php

declare(strict_types=1);

namespace Studeo\ContentInertiaVue\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Studeo\Content\Actions\CreateBlockAction;
use Studeo\Content\Actions\DeleteBlockAction;
use Studeo\Content\Actions\ReorderBlocksAction;
use Studeo\Content\Actions\UpdateBlockAction;
use Studeo\Content\Http\ActorContext;
use Studeo\Content\Http\HttpCapabilitiesResolver;
use Studeo\Content\Http\Requests\ReorderBlocksRequest;
use Studeo\Content\Http\Requests\StoreBlockRequest;
use Studeo\Content\Http\Requests\UpdateBlockRequest;
use Studeo\Content\Services\ContentMutationGuard;
use Studeo\ContentInertiaVue\Support\DraftTargetGuard;
use Studeo\ContentInertiaVue\Support\EditorPayloadBuilder;

/**
 * Handles block CRUD and reordering editor endpoints via core block Actions.
 */
final class BlockEditorController
{
    public function store(
        StoreBlockRequest $request,
        int $article,
        DraftTargetGuard $drafts,
        HttpCapabilitiesResolver $capabilities,
        ContentMutationGuard $guard,
        CreateBlockAction $action,
        ActorContext $actorContext,
        EditorPayloadBuilder $payloads,
    ): JsonResponse {
        $actorId = $actorContext->requireId();
        $model = $drafts->requireDraftArticle($article);
        $documentId = $guard->documentIdForArticle($model->id);
        $action($model, $request->toInput(), $actorId, $capabilities->forArticle($model));

        return new JsonResponse($payloads->refreshEnvelopeForDocumentId($documentId, $actorId), 201);
    }

    public function update(
        UpdateBlockRequest $request,
        int $block,
        DraftTargetGuard $drafts,
        HttpCapabilitiesResolver $capabilities,
        ContentMutationGuard $guard,
        UpdateBlockAction $action,
        ActorContext $actorContext,
        EditorPayloadBuilder $payloads,
    ): JsonResponse {
        $actorId = $actorContext->requireId();
        $model = $drafts->requireDraftBlock($block);
        $documentId = $guard->documentIdForBlock($model->id);
        $action($model, $request->toInput(), $actorId, $capabilities->forBlock($model));

        return new JsonResponse($payloads->refreshEnvelopeForDocumentId($documentId, $actorId));
    }

    public function reorder(
        ReorderBlocksRequest $request,
        int $article,
        DraftTargetGuard $drafts,
        HttpCapabilitiesResolver $capabilities,
        ContentMutationGuard $guard,
        ReorderBlocksAction $action,
        ActorContext $actorContext,
        EditorPayloadBuilder $payloads,
    ): JsonResponse {
        $actorId = $actorContext->requireId();
        $model = $drafts->requireDraftArticle($article);
        $documentId = $guard->documentIdForArticle($model->id);
        $action($model, $request->toInput(), $actorId, $capabilities->forArticle($model));

        return new JsonResponse($payloads->refreshEnvelopeForDocumentId($documentId, $actorId));
    }

    public function destroy(
        int $block,
        DraftTargetGuard $drafts,
        HttpCapabilitiesResolver $capabilities,
        ContentMutationGuard $guard,
        DeleteBlockAction $action,
        ActorContext $actorContext,
        EditorPayloadBuilder $payloads,
    ): JsonResponse {
        $actorId = $actorContext->requireId();
        $model = $drafts->requireDraftBlock($block);
        $documentId = $guard->documentIdForBlock($model->id);
        $action($model, $actorId, $capabilities->forBlock($model));

        return new JsonResponse($payloads->refreshEnvelopeForDocumentId($documentId, $actorId));
    }
}
