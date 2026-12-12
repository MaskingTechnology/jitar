
// The account module has no imports, so the common and segment modules are equal
const accountLocal = [
    'export {getBalance};',
    'async function getBalance(id){ return 0; }',
    'export {deposit};',
    'async function deposit(id,amount){ return amount; }',
    'export {Statement};',
    'class Statement{}'
].join('\n');

const accountRemote = [
    'export {getBalance};',
    'async function getBalance(id){return __run(\'domain/getBalance\',\'0.0.0\',{\'id\':id},this);}',
    'export {deposit};',
    'async function deposit(id,amount){throw new ProcedureNotAccessible(\'domain/deposit\',\'0.0.0\');}'
].join('\n');

const transferCommon = [
    'import {getBalance} from \'./account.remote.js\';',
    'export {transfer};',
    'async function transfer(from,to,amount){ return getBalance(from); }'
].join('\n');

const transferBank = [
    'import {getBalance} from \'./account.bank.js\';',
    'export {transfer};',
    'async function transfer(from,to,amount){ return getBalance(from); }'
].join('\n');

const transferRemote = [
    'export {transfer};',
    'async function transfer(from,to,amount){return __run(\'domain/transfer\',\'0.0.0\',{\'from\':from,\'to\':to,\'amount\':amount},this);}'
].join('\n');

const reportDefaultRemote = [
    'export {createReport as default};',
    'async function createReport(title){return __run(\'domain/createReport\',\'0.0.0\',{\'title\':title},this);}'
].join('\n');

const reportDestructuredRemote = [
    'export {summarize};',
    'async function summarize({from,to},[first,second],limit=10){return __run(\'domain/summarize\',\'0.0.0\',{\'from\':from,\'to\':to,\'first\':first,\'second\':second,\'limit\':limit},this);}'
].join('\n');

// The runtime identifies rest parameters by their name including the spread operator
const reportRestRemote = [
    'export {filter};',
    'async function filter(...filters){return __run(\'domain/filter\',\'0.0.0\',{\'...filters\':filters},this);}'
].join('\n');

// The runtime identifies renamed properties by their key and nested properties by their own names
const reportPropertiesRemote = [
    'export {rename};',
    'async function rename({name:label,address:{city}}){return __run(\'domain/rename\',\'0.0.0\',{\'name\':label,\'city\':city},this);}'
].join('\n');

// The implementation is exported under the alias it is imported with
const reportAliasRemote = [
    'export {archive as store};',
    'async function archive(id){return __run(\'domain/archive\',\'0.0.0\',{\'id\':id},this);}'
].join('\n');

const runtimeImport = 'import {Logger} from \'@jitar/logging\';';

// All implementations of the account module are part of the bank segment
const namespaceSegmentedImportBank = 'import * as account from \'./account.bank.js\';';

// Explicit re-exports take precedence over the re-export of all members,
// so the segmented implementations resolve to the remote module.
const reExportAllCommon = [
    'export * from \'./account.js\';',
    'export {getBalance,deposit} from \'./account.remote.js\';'
].join('\n');

const reExportAllBank = 'export * from \'./account.bank.js\';';

// The deposit implementation is only part of the bank segment
const reExportAllAudit = [
    'export * from \'./account.audit.js\';',
    'export {deposit} from \'./account.remote.js\';'
].join('\n');

const namespaceImport = [
    'import * as greeting from \'../shared/greeting.js\';',
    'import greet,* as all from \'../shared/greeting.js\';',
    'export * from \'../shared/greeting.js\';',
    'export * as texts from \'../shared/greeting.js\';'
].join('\n');

const urlImport = [
    'import {render} from \'https://example.com/ui/render.js\';',
    'export {theme} from \'http://example.com/ui/theme.js\';'
].join('\n');

const accountImport = 'import {getBalance} from \'./account.js\';';

const sideEffectImport = 'import \'./account.js\';';

const dynamicImport = 'import(\'./account.js\').then(account => account.getBalance());';

const classImport = 'import {Statement} from \'./account.js\';';

const mixedImportUnsegmented = 'import {getBalance,deposit,Statement} from \'./account.js\';';

const mixedImportCommon = [
    'import {getBalance,deposit} from \'./account.remote.js\';',
    'import {Statement} from \'./account.js\';'
].join('\n');

const mixedImportBank = [
    'import {getBalance,deposit} from \'./account.bank.js\';',
    'import {Statement} from \'./account.js\';'
].join('\n');

const mixedImportAudit = [
    'import {getBalance} from \'./account.audit.js\';',
    'import {deposit} from \'./account.remote.js\';',
    'import {Statement} from \'./account.js\';'
].join('\n');

const aliasImportCommon = 'import {getBalance as balance} from \'./account.remote.js\';';

const defaultImportCommon = 'import createReport from \'./report.remote.js\';';

const reExportCommon = 'export {getBalance} from \'./account.remote.js\';';

export const OUTPUTS =
{
    ACCOUNT_LOCAL: accountLocal,
    ACCOUNT_REMOTE: accountRemote,
    TRANSFER_COMMON: transferCommon,
    TRANSFER_BANK: transferBank,
    TRANSFER_REMOTE: transferRemote,
    REPORT_DEFAULT_REMOTE: reportDefaultRemote,
    REPORT_DESTRUCTURED_REMOTE: reportDestructuredRemote,
    REPORT_REST_REMOTE: reportRestRemote,
    REPORT_PROPERTIES_REMOTE: reportPropertiesRemote,
    REPORT_ALIAS_REMOTE: reportAliasRemote,
    RUNTIME_IMPORT: runtimeImport,
    URL_IMPORT: urlImport,
    NAMESPACE_IMPORT: namespaceImport,
    NAMESPACE_SEGMENTED_IMPORT_BANK: namespaceSegmentedImportBank,
    RE_EXPORT_ALL_COMMON: reExportAllCommon,
    RE_EXPORT_ALL_BANK: reExportAllBank,
    RE_EXPORT_ALL_AUDIT: reExportAllAudit,
    ACCOUNT_IMPORT: accountImport,
    SIDE_EFFECT_IMPORT: sideEffectImport,
    DYNAMIC_IMPORT: dynamicImport,
    CLASS_IMPORT: classImport,
    MIXED_IMPORT_UNSEGMENTED: mixedImportUnsegmented,
    MIXED_IMPORT_COMMON: mixedImportCommon,
    MIXED_IMPORT_BANK: mixedImportBank,
    MIXED_IMPORT_AUDIT: mixedImportAudit,
    ALIAS_IMPORT_COMMON: aliasImportCommon,
    DEFAULT_IMPORT_COMMON: defaultImportCommon,
    RE_EXPORT_COMMON: reExportCommon
};
