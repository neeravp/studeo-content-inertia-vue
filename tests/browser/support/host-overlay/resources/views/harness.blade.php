@php
    $nonce = \Illuminate\Support\Facades\Vite::cspNonce();
@endphp
<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>{{ $contentTitle ?? __('content-inertia-vue::content.gallery.title') }}</title>
    <meta inertia="robots" name="robots" content="{{ $contentRobots ?? 'noindex, nofollow' }}">
    <link rel="stylesheet" href="/harness.css">
    <script type="module" src="/assets/harness.js"></script>
    <style{!! $nonce ? ' nonce="'.e($nonce).'"' : '' !!}>#nprogress .bar { background: var(--content-accent, var(--studeo-color-accent)) !important; }</style>
    @inertiaHead
</head>
<body class="studeo-content-shell">
    @inertia
</body>
</html>
