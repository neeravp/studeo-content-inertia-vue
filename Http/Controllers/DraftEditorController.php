<?php

declare(strict_types=1);

namespace Studeo\ContentInertiaVue\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Studeo\Content\Actions\DiscardDraftAction;
use Studeo\Content\Actions\PromoteDraftAction;
use Studeo\Content\Actions\StartDraftAction;
use Studeo\Content\Http\ActorContext;
use Studeo\Content\Http\Requests\DiscardDraftRequest;
use Studeo\Content\Http\Requests\PromoteDraftRequest;
use Studeo\Content\Http\Requests\StartDraftRequest;
use Studeo\ContentInertiaVue\Support\EditorPayloadBuilder;

/**
 * Handles draft start, promote, and discard editor endpoints via core draft Actions.
 */
final class DraftEditorController
{
    public function start(
        StartDraftRequest $request,
        StartDraftAction $action,
        ActorContext $actorContext,
        EditorPayloadBuilder $payloads,
    ): JsonResponse {
        $actorId = $actorContext->requireId();
        $draft = $action($request->toInput(), $actorId);
        $status = $draft->wasRecentlyCreated ? 201 : 200;

        return new JsonResponse($payloads->refreshEnvelopeForDocument($draft, $actorId), $status);
    }

    public function promote(
        PromoteDraftRequest $request,
        PromoteDraftAction $action,
        ActorContext $actorContext,
        EditorPayloadBuilder $payloads,
    ): JsonResponse {
        $actorId = $actorContext->requireId();
        $published = $action($request->toInput(), $actorId);

        return new JsonResponse($payloads->refreshEnvelopeForDocument($published, $actorId));
    }

    public function discard(
        DiscardDraftRequest $request,
        DiscardDraftAction $action,
        ActorContext $actorContext,
        EditorPayloadBuilder $payloads,
    ): JsonResponse {
        $actorId = $actorContext->requireId();
        $input = $request->toInput();
        $action($input, $actorId);

        return new JsonResponse($payloads->refreshEnvelope($input->documentable_type, $input->documentable_id, $actorId));
    }
}
