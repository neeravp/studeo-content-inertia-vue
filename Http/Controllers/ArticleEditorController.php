<?php

declare(strict_types=1);

namespace Studeo\ContentInertiaVue\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Studeo\Content\Actions\CreateArticleAction;
use Studeo\Content\Actions\DeleteArticleAction;
use Studeo\Content\Actions\ReorderArticlesAction;
use Studeo\Content\Actions\StampRepeatableArticleAction;
use Studeo\Content\Actions\UpdateArticleAction;
use Studeo\Content\Http\ActorContext;
use Studeo\Content\Http\HttpCapabilitiesResolver;
use Studeo\Content\Http\Requests\ReorderArticlesRequest;
use Studeo\Content\Http\Requests\StampRepeatableArticleRequest;
use Studeo\Content\Http\Requests\StoreArticleRequest;
use Studeo\Content\Http\Requests\UpdateArticleRequest;
use Studeo\Content\Services\ContentMutationGuard;
use Studeo\ContentInertiaVue\Support\DraftTargetGuard;
use Studeo\ContentInertiaVue\Support\EditorPayloadBuilder;

/**
 * Handles article CRUD, repeatable stamping, and reordering editor endpoints via core article Actions.
 */
final class ArticleEditorController
{
    public function store(
        StoreArticleRequest $request,
        int $section,
        DraftTargetGuard $drafts,
        HttpCapabilitiesResolver $capabilities,
        CreateArticleAction $action,
        ActorContext $actorContext,
        EditorPayloadBuilder $payloads,
    ): JsonResponse {
        $actorId = $actorContext->requireId();
        $model = $drafts->requireDraftSection($section);
        $action($model, $request->toInput(), $actorId, $capabilities->forSection($model));

        return new JsonResponse($payloads->refreshEnvelopeForDocumentId($model->document_id, $actorId), 201);
    }

    public function stamp(
        StampRepeatableArticleRequest $request,
        int $section,
        DraftTargetGuard $drafts,
        StampRepeatableArticleAction $action,
        ActorContext $actorContext,
        EditorPayloadBuilder $payloads,
    ): JsonResponse {
        $actorId = $actorContext->requireId();
        $model = $drafts->requireDraftSection($section);
        $action($model, $request->toInput(), $actorId);

        return new JsonResponse($payloads->refreshEnvelopeForDocumentId($model->document_id, $actorId), 201);
    }

    public function update(
        UpdateArticleRequest $request,
        int $article,
        DraftTargetGuard $drafts,
        HttpCapabilitiesResolver $capabilities,
        ContentMutationGuard $guard,
        UpdateArticleAction $action,
        ActorContext $actorContext,
        EditorPayloadBuilder $payloads,
    ): JsonResponse {
        $actorId = $actorContext->requireId();
        $model = $drafts->requireDraftArticle($article);
        $documentId = $guard->documentIdForArticle($model->id);
        $action($model, $request->toInput(), $actorId, $capabilities->forArticle($model));

        return new JsonResponse($payloads->refreshEnvelopeForDocumentId($documentId, $actorId));
    }

    public function reorder(
        ReorderArticlesRequest $request,
        int $section,
        DraftTargetGuard $drafts,
        HttpCapabilitiesResolver $capabilities,
        ReorderArticlesAction $action,
        ActorContext $actorContext,
        EditorPayloadBuilder $payloads,
    ): JsonResponse {
        $actorId = $actorContext->requireId();
        $model = $drafts->requireDraftSection($section);
        $action($model, $request->toInput(), $actorId, $capabilities->forSection($model));

        return new JsonResponse($payloads->refreshEnvelopeForDocumentId($model->document_id, $actorId));
    }

    public function destroy(
        int $article,
        DraftTargetGuard $drafts,
        HttpCapabilitiesResolver $capabilities,
        ContentMutationGuard $guard,
        DeleteArticleAction $action,
        ActorContext $actorContext,
        EditorPayloadBuilder $payloads,
    ): JsonResponse {
        $actorId = $actorContext->requireId();
        $model = $drafts->requireDraftArticle($article);
        $documentId = $guard->documentIdForArticle($model->id);
        $action($model, $actorId, $capabilities->forArticle($model));

        return new JsonResponse($payloads->refreshEnvelopeForDocumentId($documentId, $actorId));
    }
}
