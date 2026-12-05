<?php

declare(strict_types=1);

namespace Studeo\ContentInertiaVue\Http\Middleware;

use Illuminate\Contracts\Container\Container;
use Illuminate\Http\Request;
use Inertia\Middleware;
use Studeo\Content\Contracts\ContentActorResolver;

/**
 * Configures Inertia's root Blade view and shares minimal non-PII Content actor state.
 */
final class HandleContentInertiaRequests extends Middleware
{
    public function __construct(
        private readonly Container $container,
    ) {}

    public function rootView(Request $request): string
    {
        $configured = config('content-inertia-vue.root_view', 'content-inertia-vue::app');

        if ($this->isNonEmptyString($configured)) {
            /** @var string $configured */
            return $configured;
        }

        return 'content-inertia-vue::app';
    }

    /**
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'content' => [
                'authenticated' => $this->resolveActorId() !== null,
            ],
        ];
    }

    private function resolveActorId(): ?string
    {
        /** @var ContentActorResolver $actors */
        $actors = $this->container->make(ContentActorResolver::class);

        return $actors->resolveActorId();
    }

    private function isNonEmptyString(mixed $value): bool
    {
        return is_string($value) && $value !== '';
    }
}
