
const defaultsFile = 'defaults.json';
const configuredFile = 'configured.json';
const classesFile = 'classes.json';
const versionsFile = 'versions.json';
const directoryFile = 'directory.json';
const indexDefaultFile = 'indexDefault.json';
const reindexDefaultFile = 'reindexDefault.json';
const duplicateVersionFile = 'duplicateVersion.json';
const invalidAccessFile = 'invalidAccess.json';
const invalidVersionFile = 'invalidVersion.json';
const sameConfiguredFile = 'sameConfigured.json';
const conflictVersionFile = 'conflictVersion.json';
const conflictAccessFile = 'conflictAccess.json';
const conflictAliasFile = 'conflictAlias.json';
const directGreetFile = 'directGreet.json';
const splitFirstFile = 'splitFirst.json';
const splitSecondFile = 'splitSecond.json';
const splitSameVersionFile = 'splitSameVersion.json';
const anonymousDefaultFile = 'anonymousDefault.json';
const anonymousDefaultAliasFile = 'anonymousDefaultAlias.json';
const anonymousRootFile = 'anonymousRoot.json';
const anonymousReExportFile = 'anonymousReExport.json';
const rootFile = 'root.json';
const reExportFirstFile = 'reExportFirst.json';
const reExportLastFile = 'reExportLast.json';
const notationFile = 'notation.json';
const nestedFile = 'nested/remote.json';

// Contains the .json text in its name before the extension
const jsonInNameFile = 'orders.jsonapi.json';
const syncFile = 'sync.json';
const valuesFile = 'values.json';
const missingModuleFile = 'missingModule.json';
const invalidJsonFile = 'invalidJson.json';
const missingFile = 'missing.json';

// The file manager drops the trailing slash when loading the file, but the segment name
// is extracted from the given filename, which has no file name after the slash.
const trailingSlashFile = 'trailingSlash/';
const trailingSlashLocation = 'trailingSlash';

// Imports a function without any configuration
const defaultsContent = {
    './domain/math': { 'add': {} }
};

// Imports functions with access, version and alias configuration
const configuredContent = {
    './domain/math': {
        'add': { 'access': 'public', 'version': '1.2.3' },
        'minus': { 'as': 'deduct', 'access': 'protected' }
    }
};

// Imports a class, and a function that is exported under an alias
const classesContent = {
    './domain/math': { 'Calculator': {}, 'minus': {} }
};

// Imports two functions under the same name, with a different version
const versionsContent = {
    './domain/math': {
        'add': { 'version': '1.0.0' },
        'minus': { 'as': 'add', 'version': '2.0.0' }
    }
};

// Refers to a folder, so it resolves to its index module that re-exports the function
const directoryContent = {
    './domain': { 'greet': { 'access': 'public' } }
};

// Imports the default export from the index module of a folder
const indexDefaultContent = {
    './shop': { 'default': {} }
};

// Imports the default export from a module whose filename only ends with index.js
const reindexDefaultContent = {
    './shop/reindex': { 'default': {} }
};

// Imports two functions under the same name, with the same (default) version
const duplicateVersionContent = {
    './domain/math': {
        'add': {},
        'minus': { 'as': 'add' }
    }
};

// Imports a function with an access level and a version that are not valid
const invalidAccessContent = {
    './domain/math': { 'add': { 'access': 'Public' } }
};

const invalidVersionContent = {
    './domain/math': { 'add': { 'version': '1.2.3.4' } }
};

// Imports a function of the configured segment with the same configuration
const sameConfiguredContent = {
    './domain/math': { 'add': { 'access': 'public', 'version': '1.2.3' } }
};

// Imports a function of the configured segment with a different version, access or alias
const conflictVersionContent = {
    './domain/math': { 'add': { 'access': 'public', 'version': '2.0.0' } }
};

const conflictAccessContent = {
    './domain/math': { 'add': { 'access': 'private', 'version': '1.2.3' } }
};

const conflictAliasContent = {
    './domain/math': { 'add': { 'as': 'sum', 'access': 'public', 'version': '1.2.3' } }
};

// Imports the function of the directory segment from its own module instead of the re-exporting index module
const directGreetContent = {
    './domain/greet': { 'default': { 'access': 'public' } }
};

// Imports the functions of the versions segment under the same name, but split over separate segments
const splitFirstContent = {
    './domain/math': { 'add': { 'version': '1.0.0' } }
};

const splitSecondContent = {
    './domain/math': { 'minus': { 'as': 'add', 'version': '2.0.0' } }
};

// Imports another function under the same name and with the same version as the split first segment
const splitSameVersionContent = {
    './domain/math': { 'minus': { 'as': 'add', 'version': '1.0.0' } }
};

// Imports anonymous default exports, without and with an alias, from the root folder
// and through a re-exporting index module
const anonymousDefaultContent = {
    './domain/report': { 'default': {} }
};

const anonymousDefaultAliasContent = {
    './domain/report': { 'default': { 'as': 'createReport' } }
};

const anonymousRootContent = {
    './summary': { 'default': {} }
};

const anonymousReExportContent = {
    './reports/index': { 'monthly': {} }
};

// Imports from a module in the root folder that re-exports through an index module
const rootContent = {
    './root': { 'greet': {} }
};

// Imports a function through its re-exporting index module and from its own module,
// with the re-exporting module listed first and last
const reExportFirstContent = {
    './domain': { 'greet': { 'access': 'public' } },
    './domain/greet': { 'default': { 'as': 'welcome', 'access': 'protected', 'version': '1.2.0' } }
};

const reExportLastContent = {
    './domain/greet': { 'default': { 'as': 'welcome', 'access': 'protected', 'version': '1.2.0' } },
    './domain': { 'greet': { 'access': 'public' } }
};

// Uses whitespace, no relative prefix and an explicit extension
const notationContent = {
    ' domain/math.js ': { ' add ': {} }
};

const syncContent = {
    './domain/sync': { 'syncGreet': {} }
};

const valuesContent = {
    './domain/values': { 'value': {} }
};

const missingModuleContent = {
    './domain/missing': { 'add': {} }
};

const invalidJsonContent = '{ invalid';

const trailingSlashContent = {};

export const SEGMENT_FILES =
{
    DEFAULTS: defaultsFile,
    CONFIGURED: configuredFile,
    CLASSES: classesFile,
    VERSIONS: versionsFile,
    DIRECTORY: directoryFile,
    INDEX_DEFAULT: indexDefaultFile,
    REINDEX_DEFAULT: reindexDefaultFile,
    DUPLICATE_VERSION: duplicateVersionFile,
    INVALID_ACCESS: invalidAccessFile,
    INVALID_VERSION: invalidVersionFile,
    SAME_CONFIGURED: sameConfiguredFile,
    CONFLICT_VERSION: conflictVersionFile,
    CONFLICT_ACCESS: conflictAccessFile,
    CONFLICT_ALIAS: conflictAliasFile,
    DIRECT_GREET: directGreetFile,
    SPLIT_FIRST: splitFirstFile,
    SPLIT_SECOND: splitSecondFile,
    SPLIT_SAME_VERSION: splitSameVersionFile,
    ANONYMOUS_DEFAULT: anonymousDefaultFile,
    ANONYMOUS_DEFAULT_ALIAS: anonymousDefaultAliasFile,
    ANONYMOUS_ROOT: anonymousRootFile,
    ANONYMOUS_RE_EXPORT: anonymousReExportFile,
    ROOT: rootFile,
    RE_EXPORT_FIRST: reExportFirstFile,
    RE_EXPORT_LAST: reExportLastFile,
    NOTATION: notationFile,
    NESTED: nestedFile,
    JSON_IN_NAME: jsonInNameFile,
    SYNC: syncFile,
    VALUES: valuesFile,
    MISSING_MODULE: missingModuleFile,
    INVALID_JSON: invalidJsonFile,
    MISSING: missingFile,
    TRAILING_SLASH: trailingSlashFile
};

export const SEGMENT_CONTENTS: Record<string, string> =
{
    [defaultsFile]: JSON.stringify(defaultsContent),
    [configuredFile]: JSON.stringify(configuredContent),
    [classesFile]: JSON.stringify(classesContent),
    [versionsFile]: JSON.stringify(versionsContent),
    [directoryFile]: JSON.stringify(directoryContent),
    [indexDefaultFile]: JSON.stringify(indexDefaultContent),
    [reindexDefaultFile]: JSON.stringify(reindexDefaultContent),
    [duplicateVersionFile]: JSON.stringify(duplicateVersionContent),
    [invalidAccessFile]: JSON.stringify(invalidAccessContent),
    [invalidVersionFile]: JSON.stringify(invalidVersionContent),
    [sameConfiguredFile]: JSON.stringify(sameConfiguredContent),
    [conflictVersionFile]: JSON.stringify(conflictVersionContent),
    [conflictAccessFile]: JSON.stringify(conflictAccessContent),
    [conflictAliasFile]: JSON.stringify(conflictAliasContent),
    [directGreetFile]: JSON.stringify(directGreetContent),
    [splitFirstFile]: JSON.stringify(splitFirstContent),
    [splitSecondFile]: JSON.stringify(splitSecondContent),
    [splitSameVersionFile]: JSON.stringify(splitSameVersionContent),
    [anonymousDefaultFile]: JSON.stringify(anonymousDefaultContent),
    [anonymousDefaultAliasFile]: JSON.stringify(anonymousDefaultAliasContent),
    [anonymousRootFile]: JSON.stringify(anonymousRootContent),
    [anonymousReExportFile]: JSON.stringify(anonymousReExportContent),
    [rootFile]: JSON.stringify(rootContent),
    [reExportFirstFile]: JSON.stringify(reExportFirstContent),
    [reExportLastFile]: JSON.stringify(reExportLastContent),
    [notationFile]: JSON.stringify(notationContent),
    [nestedFile]: JSON.stringify(defaultsContent),
    [jsonInNameFile]: JSON.stringify(defaultsContent),
    [syncFile]: JSON.stringify(syncContent),
    [valuesFile]: JSON.stringify(valuesContent),
    [missingModuleFile]: JSON.stringify(missingModuleContent),
    [invalidJsonFile]: invalidJsonContent,
    [trailingSlashLocation]: JSON.stringify(trailingSlashContent)
};
