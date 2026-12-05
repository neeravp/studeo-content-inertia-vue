<?php

declare(strict_types=1);

namespace Studeo\ContentInertiaVue\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Studeo\Content\Actions\CreateSectionAction;
use Studeo\Content\Actions\DeleteSectionAction;
use Studeo\Content\Actions\ReorderSectionsAction;
use Studeo\Content\Actions\UpdateSectionAction;
use Studeo\Content\Http\ActorContext;
use Studeo\Content\Http\HttpCapabilitiesResolver;
use Studeo\Content\Http\Requests\ReorderSectionsRequest;
use Studeo\Content\Http\Requests\StoreSectionRequest;
use Studeo\Content\Http\Requests\UpdateSectionRequest;
use Studeo\Content\Services\ContentMutationGuard;
use Studeo\ContentInertiaVue\Support\DraftTargetGuard;
use Studeo\ContentInertiaVue\Support\EditorPayloadBuilder;

/**
 * Handles section CRUD and reordering editor endpoints via core section Actions.
 */
final class SectionEditorController
{
    public function store(
        StoreSectionRequest $request,
        int $document,
        DraftTargetGuard $drafts,
        HttpCapabilitiesResolver $capabilities,
        CreateSectionAction $action,
        ActorContext $actorContext,
        EditorPayloadBuilder $payloads,
    ): JsonResponse {
        $actorId = $actorContext->requireId();
        $model = $drafts->requireDraftDocument($document);
        $action($model, $request->toInput(), $actorId, $capabilities->forDocument($model));

        return new JsonResponse($payloads->refreshEnvelopeForDocument($model, $actorId), 201);
    }

    public function update(
        UpdateSectionRequest $request,
        int $section,
        DraftTargetGuard $drafts,
        HttpCapabilitiesResolver $capabilities,
        UpdateSectionAction $action,
        ActorContext $actorContext,
        EditorPayloadBuilder $payloads,
    ): JsonResponse {
        $actorId = $actorContext->requireId();
        $model = $drafts->requireDraftSection($section);
        $action($model, $request->toInput(), $actorId, $capabilities->forSection($model));

        return new JsonResponse($payloads->refreshEnvelopeForDocumentId($model->document_id, $actorId));
    }

    public function reorder(
        ReorderSectionsRequest $request,
        int $document,
        DraftTargetGuard $drafts,
        HttpCapabilitiesResolver $capabilities,
        ReorderSectionsAction $action,
        ActorContext $actorContext,
        EditorPayloadBuilder $payloads,
    ): JsonResponse {
        $actorId = $actorContext->requireId();
        $model = $drafts->requireDraftDocument($document);
        $action($model, $request->toInput(), $actorId, $capabilities->forDocument($model));

        return new JsonResponse($payloads->refreshEnvelopeForDocument($model, $actorId));
    }

    public function destroy(
        int $section,
        DraftTargetGuard $drafts,
        HttpCapabilitiesResolver $capabilities,
        ContentMutationGuard $guard,
        DeleteSectionAction $action,
        ActorContext $actorContext,
        EditorPayloadBuilder $payloads,
    ): JsonResponse {
        $actorId = $actorContext->requireId();
        $model = $drafts->requireDraftSection($section);
        $documentId = $guard->documentIdForSection($model->id);
        $action($model, $actorId, $capabilities->forSection($model));

        return new JsonResponse($payloads->refreshEnvelopeForDocumentId($documentId, $actorId));
    }
}
