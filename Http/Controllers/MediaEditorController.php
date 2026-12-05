<?php

declare(strict_types=1);

namespace Studeo\ContentInertiaVue\Http\Controllers;

use Illuminate\Contracts\Config\Repository as ConfigRepository;
use Illuminate\Contracts\Validation\Factory as ValidationFactory;
use Illuminate\Http\JsonResponse;
use Studeo\Content\Actions\UploadContentMediaAction;
use Studeo\Content\Http\ActorContext;
use Studeo\Content\Http\Requests\UploadMediaRequest;

/**
 * Handles multipart media uploads for the Inertia Vue editor via UploadContentMediaAction.
 */
final class MediaEditorController
{
    public function store(
        UploadMediaRequest $request,
        UploadContentMediaAction $action,
        ActorContext $actorContext,
        ConfigRepository $config,
        ValidationFactory $validator,
    ): JsonResponse {
        $maxKb = $this->uploadMaxKb($config);
        $validator->make(['file' => $request->file('file')], [
            'file' => ['required', 'file', "max:{$maxKb}"],
        ])->validate();

        $stored = $action($request->toInput(), $actorContext->requireId());

        return new JsonResponse(['media' => $stored->toArray()], 201);
    }

    private function uploadMaxKb(ConfigRepository $config): int
    {
        $configured = $config->get('content-inertia-vue.upload_max_kb', 10240);

        return is_numeric($configured) ? max(1, (int) $configured) : 10240;
    }
}
