import { expect, test } from 'vitest';

import { contentPages, resolveContentPage } from '../../resources/js/index';

test('resolveContentPage resolves default and custom prefixes and throws on unknown pages', () => {
    expect(resolveContentPage('Content/Gallery')).toBe(contentPages.Gallery);
    expect(resolveContentPage('Gallery')).toBe(contentPages.Gallery);
    expect(resolveContentPage('Content/Showcase')).toBe(contentPages.Showcase);
    expect(resolveContentPage('Showcase')).toBe(contentPages.Showcase);
    expect(resolveContentPage('Custom/Gallery', 'Custom/')).toBe(contentPages.Gallery);
    expect(() => resolveContentPage('Content/Missing')).toThrow('Unknown Content page [Content/Missing].');
});
