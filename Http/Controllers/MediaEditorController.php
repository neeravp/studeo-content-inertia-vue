<?php

declare(strict_types=1);

namespace Studeo\ContentInertiaVue\Http\Controllers;

use Illuminate\Contracts\Validation\Factory as ValidationFactory;
use Illuminate\Http\JsonResponse;
use Studeo\Content\Actions\UploadContentMediaAction;
use Studeo\Content\Http\ActorContext;
use Studeo\Content\Http\Requests\UploadMediaRequest;
use Studeo\ContentInertiaVue\Support\MediaUploadPolicy;

/**
 * Handles multipart media uploads for the Inertia Vue editor via UploadContentMediaAction.
 */
final class MediaEditorController
{
    public function store(
        UploadMediaRequest $request,
        UploadContentMediaAction $action,
        ActorContext $actorContext,
        MediaUploadPolicy $uploadPolicy,
        ValidationFactory $validator,
    ): JsonResponse {
        $input = $request->toInput();
        $maxKb = $uploadPolicy->maxKilobytes($input->preset);
        $validator->make(['file' => $request->file('file')], [
            'file' => ['required', 'file', "max:{$maxKb}"],
        ])->validate();

        $stored = $action($input, $actorContext->requireId());

        return new JsonResponse(['media' => $stored->toArray()], 201);
    }
}
