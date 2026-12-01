
import { describe, expect, it } from 'vitest';

import { MODULES } from './fixtures';

describe('source/segment/models/Module', () =>
{
    describe('.isRoot()', () =>
    {
        it('should be a root module when it is located in the root folder', () =>
        {
            const isRoot = MODULES.ROOT.isRoot();

            expect(isRoot).toBeTruthy();
        });

        it('should not be a root module when it is located in a folder', () =>
        {
            const isRoot = MODULES.ACCOUNT.isRoot();

            expect(isRoot).toBeFalsy();
        });
    });

    describe('.isIndex()', () =>
    {
        it('should be an index module when its filename is index.js', () =>
        {
            const isIndex = MODULES.REPORTING_INDEX.isIndex();

            expect(isIndex).toBeTruthy();
        });

        it('should not be an index module when its filename only ends with index.js', () =>
        {
            const isIndex = MODULES.REINDEX.isIndex();

            expect(isIndex).toBeFalsy();
        });

        it('should not be an index module for another filename', () =>
        {
            const isIndex = MODULES.ACCOUNT.isIndex();

            expect(isIndex).toBeFalsy();
        });
    });
});
