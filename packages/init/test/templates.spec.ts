
import { describe, expect, it } from 'vitest';

import { TEMPLATES } from './fixtures';

// All packages share one version, but the version script doesn't update the templates.
// These tests fail when a release would ship templates that install an older version.

describe('templates', () =>
{
    it.each(TEMPLATES.ALL)('should not install an older jitar release in the $name template', ({ jitarRange }) =>
    {
        const release = TEMPLATES.getRelease(jitarRange);

        expect(release).toBeGreaterThanOrEqual(TEMPLATES.PACKAGE_RELEASE);
    });

    it.each(TEMPLATES.WITH_PLUGIN)('should use the same version for jitar and the plugin in the $name template', ({ jitarRange, pluginRange }) =>
    {
        expect(pluginRange).toBe(jitarRange);
    });
});
