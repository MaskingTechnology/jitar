
import { describe, expect, it } from 'vitest';

import { LOCAL_GENERATORS, OUTPUTS } from './fixtures';

describe('target/module/LocalGenerator', () =>
{
    describe('.generate()', () =>
    {
        // The RewriteItemNotFound error can't be triggered from the public API,
        // because the rewritten items are always taken from the module's own statements.

        describe('skipped rewrites', () =>
        {
            it('should keep local exports as is', () =>
            {
                const code = LOCAL_GENERATORS.ACCOUNT.generate();

                expect(code).toBe(OUTPUTS.ACCOUNT_LOCAL);
            });

            it('should keep imports of runtime modules as is', () =>
            {
                const code = LOCAL_GENERATORS.RUNTIME_IMPORT.generate();

                expect(code).toBe(OUTPUTS.RUNTIME_IMPORT);
            });

            it('should generate valid namespace imports and re-exports of an unsegmented module', () =>
            {
                const code = LOCAL_GENERATORS.NAMESPACE_IMPORT.generate();

                expect(code).toBe(OUTPUTS.NAMESPACE_IMPORT);
            });

            it('should keep imports and re-exports of remote (URL) modules as is', () =>
            {
                const code = LOCAL_GENERATORS.URL_IMPORT.generate();

                expect(code).toBe(OUTPUTS.URL_IMPORT);
            });
        });

        describe('resource modules', () =>
        {
            it('should not rewrite imports of a segmented resource module to the remote module', () =>
            {
                const code = LOCAL_GENERATORS.RESOURCE_IMPORT.generate();

                expect(code).toBe(OUTPUTS.ACCOUNT_IMPORT);
            });

            it('should not rewrite imports of a segmented resource module to the segment module', () =>
            {
                const code = LOCAL_GENERATORS.RESOURCE_IMPORT_BANK.generate();

                expect(code).toBe(OUTPUTS.ACCOUNT_IMPORT);
            });
        });

        describe('application modules', () =>
        {
            it('should keep side effect imports of a segmented module to the common module', () =>
            {
                const code = LOCAL_GENERATORS.SIDE_EFFECT_IMPORT.generate();

                expect(code).toBe(OUTPUTS.SIDE_EFFECT_IMPORT);
            });

            it('should keep imports of an unsegmented module to the common module', () =>
            {
                const code = LOCAL_GENERATORS.MIXED_IMPORT_UNSEGMENTED.generate();

                expect(code).toBe(OUTPUTS.MIXED_IMPORT_UNSEGMENTED);
            });

            it('should keep imports of non-implementations of a segmented module to the common module', () =>
            {
                const code = LOCAL_GENERATORS.CLASS_IMPORT.generate();

                expect(code).toBe(OUTPUTS.CLASS_IMPORT);
            });

            it('should split an import into a remote and a common import for a common module', () =>
            {
                const code = LOCAL_GENERATORS.MIXED_IMPORT_COMMON.generate();

                expect(code).toBe(OUTPUTS.MIXED_IMPORT_COMMON);
            });

            it('should split an import into a segment and a common import for a segment module', () =>
            {
                const code = LOCAL_GENERATORS.MIXED_IMPORT_BANK.generate();

                expect(code).toBe(OUTPUTS.MIXED_IMPORT_BANK);
            });

            it('should split an import into a segment, remote and common import for implementations in other segments', () =>
            {
                const code = LOCAL_GENERATORS.MIXED_IMPORT_AUDIT.generate();

                expect(code).toBe(OUTPUTS.MIXED_IMPORT_AUDIT);
            });

            it('should keep the alias of an aliased import', () =>
            {
                const code = LOCAL_GENERATORS.ALIAS_IMPORT.generate();

                expect(code).toBe(OUTPUTS.ALIAS_IMPORT_COMMON);
            });

            it('should rewrite a default import of a segmented implementation to the remote module', () =>
            {
                const code = LOCAL_GENERATORS.DEFAULT_IMPORT.generate();

                expect(code).toBe(OUTPUTS.DEFAULT_IMPORT_COMMON);
            });

            it('should rewrite a re-export of a segmented implementation to the remote module', () =>
            {
                const code = LOCAL_GENERATORS.RE_EXPORT.generate();

                expect(code).toBe(OUTPUTS.RE_EXPORT_COMMON);
            });
        });
    });
});
