
import { describe, expect, it } from 'vitest';

import SegmentedNamespaceNotSupported from '../../../src/target/module/errors/SegmentedNamespaceNotSupported';

import { FILENAMES, LOCAL_GENERATORS, OUTPUTS } from './fixtures';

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

            it('should rewrite a dynamic import of a segmented module to the common module and keep its chain', () =>
            {
                const code = LOCAL_GENERATORS.DYNAMIC_IMPORT.generate();

                expect(code).toBe(OUTPUTS.DYNAMIC_IMPORT);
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

        describe('namespaces of segmented modules', () =>
        {
            it('should rewrite a namespace import to the segment module when all implementations are part of the segment', () =>
            {
                const code = LOCAL_GENERATORS.NAMESPACE_SEGMENTED_IMPORT_BANK.generate();

                expect(code).toBe(OUTPUTS.NAMESPACE_SEGMENTED_IMPORT_BANK);
            });

            it('should throw a namespace not supported error for a namespace import with remote implementations', () =>
            {
                const run = () => LOCAL_GENERATORS.NAMESPACE_SEGMENTED_IMPORT_COMMON.generate();

                expect(run).toThrow(new SegmentedNamespaceNotSupported(FILENAMES.NAMESPACE_SEGMENTED_IMPORT, FILENAMES.ACCOUNT));
            });

            it('should throw a namespace not supported error for a namespace import with implementations in other segments', () =>
            {
                const run = () => LOCAL_GENERATORS.NAMESPACE_SEGMENTED_IMPORT_AUDIT.generate();

                expect(run).toThrow(new SegmentedNamespaceNotSupported(FILENAMES.NAMESPACE_SEGMENTED_IMPORT, FILENAMES.ACCOUNT));
            });

            it('should throw a namespace not supported error for a namespace re-export with remote implementations', () =>
            {
                const run = () => LOCAL_GENERATORS.NAMESPACE_SEGMENTED_EXPORT_COMMON.generate();

                expect(run).toThrow(new SegmentedNamespaceNotSupported(FILENAMES.NAMESPACE_SEGMENTED_EXPORT, FILENAMES.ACCOUNT));
            });

            it('should add explicit remote re-exports to a re-export of all members for a common module', () =>
            {
                const code = LOCAL_GENERATORS.RE_EXPORT_ALL_COMMON.generate();

                expect(code).toBe(OUTPUTS.RE_EXPORT_ALL_COMMON);
            });

            it('should rewrite a re-export of all members to the segment module when all implementations are part of the segment', () =>
            {
                const code = LOCAL_GENERATORS.RE_EXPORT_ALL_BANK.generate();

                expect(code).toBe(OUTPUTS.RE_EXPORT_ALL_BANK);
            });

            it('should add explicit remote re-exports for implementations in other segments to a re-export of all members', () =>
            {
                const code = LOCAL_GENERATORS.RE_EXPORT_ALL_AUDIT.generate();

                expect(code).toBe(OUTPUTS.RE_EXPORT_ALL_AUDIT);
            });
        });
    });
});
