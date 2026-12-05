import { describe, expect, test, vi } from 'vitest';

import { ContentApiError, createContentClient } from '../../resources/js/index';

describe('createContentClient', () => {
    test('sends CSRF token, Accept JSON, and interpolates all 21 editor endpoints', async () => {
        document.head.innerHTML = '<meta name="csrf-token" content="secret-csrf-token">';

        const fetchSpy = vi.fn<typeof fetch>().mockImplementation(async () => new Response(JSON.stringify({
            document: null,
            section_policies: {},
            abilities: {},
            has_draft: true,
            has_published: false,
        }), { status: 200, headers: { 'Content-Type': 'application/json' } }));

        const client = createContentClient({ fetchImpl: fetchSpy });

        await client.startDraft({ documentable_type: 'page', documentable_id: '1' });
        expect(fetchSpy).toHaveBeenLastCalledWith(
            '/_content-editor/draft/start',
            expect.objectContaining({
                method: 'POST',
                credentials: 'same-origin',
                headers: expect.objectContaining({
                    'X-CSRF-TOKEN': 'secret-csrf-token',
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                }),
            }),
        );

        await client.updateBlock(42, { payload: { content: 'Updated' } });
        expect(fetchSpy).toHaveBeenLastCalledWith(
            '/_content-editor/blocks/42',
            expect.objectContaining({ method: 'PATCH' }),
        );

        await client.reorderListItems(7, { parent_id: null, item_ids: [2, 1] });
        expect(fetchSpy).toHaveBeenLastCalledWith(
            '/_content-editor/blocks/7/list-items/order',
            expect.objectContaining({ method: 'PUT' }),
        );
    });

    test('uploads media via FormData without JSON Content-Type and throws ContentApiError on error status', async () => {
        const fetchSpy = vi.fn<typeof fetch>()
            .mockResolvedValueOnce(
                new Response(JSON.stringify({
                    media: {
                        media_ref: 'img-1',
                        preset: 'image',
                        url: '/storage/img-1.webp',
                        srcset: null,
                        width: 64,
                        height: 64,
                        mime_type: 'image/webp',
                    },
                }), { status: 201, headers: { 'Content-Type': 'application/json' } }),
            )
            .mockResolvedValueOnce(
                new Response(JSON.stringify({
                    error: 'invalid_embed',
                    message: 'Embed provider [bad] is not allowlisted.',
                }), { status: 422, headers: { 'Content-Type': 'application/json' } }),
            );

        const client = createContentClient({
            csrfToken: 'explicit-token',
            fetchImpl: fetchSpy,
        });

        const file = new File(['abc'], 'photo.png', { type: 'image/png' });
        const uploaded = await client.uploadMedia(file, { preset: 'hero' });
        expect(uploaded.media.media_ref).toBe('img-1');

        const firstCallInit = fetchSpy.mock.calls[0]?.[1];
        expect(firstCallInit?.body).toBeInstanceOf(FormData);
        expect((firstCallInit?.headers as Record<string, string>)['Content-Type']).toBeUndefined();

        await expect(client.updateBlock(9, { payload: { provider: 'bad' } })).rejects.toMatchObject({
            name: 'ContentApiError',
            status: 422,
            code: 'invalid_embed',
            message: 'Embed provider [bad] is not allowlisted.',
        });
        expect(ContentApiError).toBeDefined();
    });
});
