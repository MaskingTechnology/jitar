
import { ESExport, ESExportSpecifier, ESImport, ESImportSpecifier, ESModule } from '@jitar/analysis';

// The location rewriter mutates the import/export items in place,
// so every fixture is a factory that returns a fresh module.

function named(name: string): ESImportSpecifier
{
    return new ESImportSpecifier('named', name, name);
}

function exported(name: string): ESExportSpecifier
{
    return new ESExportSpecifier('named', name, name);
}

export const MODULES =
{
    FILE_IMPORT: () => new ESModule([
        new ESImport([named('greet')], './greeting')
    ]),

    FILE_IMPORT_WITH_EXTENSION: () => new ESModule([
        new ESImport([named('greet')], './greeting.js')
    ]),

    // Uses the Windows path separator
    WINDOWS_FILE_IMPORT: () => new ESModule([
        new ESImport([named('greet')], '.\\greeting')
    ]),

    DIRECTORY_IMPORT: () => new ESModule([
        new ESImport([named('config')], './config')
    ]),

    PARENT_DIRECTORY_IMPORT: () => new ESModule([
        new ESImport([named('shared')], '../shared')
    ]),

    PARENT_FILE_IMPORT: () => new ESModule([
        new ESImport([named('utils')], '../shared/utils')
    ]),

    URL_IMPORT: () => new ESModule([
        new ESImport([named('handler')], 'https://example.com/modules/handler')
    ]),

    RUNTIME_IMPORT: () => new ESModule([
        new ESImport([named('doSomething')], '@jitar/runtime')
    ]),

    LOCAL_EXPORT: () => new ESModule([
        new ESExport([exported('handler')], undefined)
    ]),

    RE_EXPORT_FILE: () => new ESModule([
        new ESExport([exported('greet')], './greeting')
    ]),

    RE_EXPORT_DIRECTORY: () => new ESModule([
        new ESExport([exported('config')], './config')
    ]),

    RE_EXPORT_RUNTIME: () => new ESModule([
        new ESExport([exported('doSomething')], '@jitar/runtime')
    ]),

    HANDLER: () => new ESModule([
        new ESImport([named('greet')], './greeting'),
        new ESImport([named('config')], './config'),
        new ESImport([named('utils')], '../shared/utils'),
        new ESImport([named('doSomething')], '@jitar/runtime'),
        new ESExport([exported('handler')], undefined),
        new ESExport([exported('reGreet')], './greeting')
    ])
};
