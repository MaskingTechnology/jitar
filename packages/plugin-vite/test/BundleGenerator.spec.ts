
import { describe, expect, it } from 'vitest';

import { BUNDLE_GENERATORS } from './fixtures';

describe('BundleGenerator', () =>
{
    describe('.generate()', () =>
    {
        it('should generate a client without segments and middleware', () =>
        {
            const code = BUNDLE_GENERATORS.EMPTY.generate();

            expect(code).toContain('const segments = [];');
            expect(code).toContain('const middleware = [];');
            expect(code).toContain('client.start();');
        });

        it('should import the segments in the given order', () =>
        {
            const code = BUNDLE_GENERATORS.SEGMENTS.generate();

            expect(code).toContain('import { default as $S0 } from "segment:first";');
            expect(code).toContain('import { default as $S1 } from "segment:second";');
            expect(code).toContain('const segments = [$S0, $S1];');
        });

        it('should import the middleware in the given order', () =>
        {
            const code = BUNDLE_GENERATORS.MIDDLEWARE.generate();

            expect(code).toContain('import { default as $M0 } from "/src/first";');
            expect(code).toContain('import { default as $M1 } from "/src/second";');
            expect(code).toContain('const middleware = [$M0, $M1];');
        });

        it('should export the Jitar client', () =>
        {
            const code = BUNDLE_GENERATORS.EMPTY.generate();

            expect(code).toContain('export * from "jitar/client";');
        });
    });
});
