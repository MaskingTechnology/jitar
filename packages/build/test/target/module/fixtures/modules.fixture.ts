
import { Parser } from '@jitar/analysis';

import { Module } from '../../../../src/source';

import { FILENAMES } from './filenames.fixture';

const parser = new Parser();

const greetingCode = `
export default async function greet(name) { return 'Hello ' + name; }
`;

const accountCode = `
export async function getBalance(id) { return 0; }
export async function deposit(id, amount) { return amount; }
export class Statement {}
`;

// Imports an implementation of another module in the same segment
const transferCode = `
import { getBalance } from './account.js';
export async function transfer(from, to, amount) { return getBalance(from); }
`;

// Imports a segmented implementation, but is not segmented itself
const pageCode = `
import { getBalance } from '../domain/account.js';
export async function show(id) { return getBalance(id); }
`;

const outsideCode = `
export const outside = true;
`;

// Contains a default export and functions with different kinds of parameters
const reportCode = `
export default async function createReport(title) { return title; }
export async function summarize({ from, to }, [first, second], limit = 10) { return limit; }
export async function filter(...filters) { return filters; }
export async function rename({ name: label, address: { city } }) { return label; }
async function archive(id) { return id; }
export { archive as store };
`;

const runtimeImportCode = `
import { Logger } from '@jitar/logging';
`;

// Imports and re-exports from remote (URL) modules
const urlImportCode = `
import { render } from 'https://example.com/ui/render.js';
export { theme } from 'http://example.com/ui/theme.js';
`;

// Imports and re-exports an unsegmented module as a namespace
const namespaceImportCode = `
import * as greeting from '../shared/greeting.js';
import greet, * as all from '../shared/greeting.js';
export * from '../shared/greeting.js';
export * as texts from '../shared/greeting.js';
`;

const namespaceSegmentedImportCode = `
import * as account from './account.js';
`;

const namespaceSegmentedExportCode = `
export * as account from './account.js';
`;

const reExportAllCode = `
export * from './account.js';
`;

const resourceImportCode = `
import { getBalance } from './account.js';
`;

const sideEffectImportCode = `
import './account.js';
`;

const dynamicImportCode = `
import('../domain/account.js').then(account => account.getBalance());
`;

const classImportCode = `
import { Statement } from './account.js';
`;

const mixedImportCode = `
import { getBalance, deposit, Statement } from './account.js';
`;

const aliasImportCode = `
import { getBalance as balance } from './account.js';
`;

const defaultImportCode = `
import createReport from './report.js';
`;

const reExportCode = `
export { getBalance } from './account.js';
`;

const greetingModule = new Module(FILENAMES.GREETING, parser.parse(greetingCode));
const accountModule = new Module(FILENAMES.ACCOUNT, parser.parse(accountCode));
const transferModule = new Module(FILENAMES.TRANSFER, parser.parse(transferCode));
const pageModule = new Module(FILENAMES.PAGE, parser.parse(pageCode));
const outsideModule = new Module(FILENAMES.OUTSIDE, parser.parse(outsideCode));
const reportModule = new Module(FILENAMES.REPORT, parser.parse(reportCode));
const runtimeImportModule = new Module(FILENAMES.RUNTIME_IMPORT, parser.parse(runtimeImportCode));
const urlImportModule = new Module(FILENAMES.URL_IMPORT, parser.parse(urlImportCode));
const namespaceImportModule = new Module(FILENAMES.NAMESPACE_IMPORT, parser.parse(namespaceImportCode));
const namespaceSegmentedImportModule = new Module(FILENAMES.NAMESPACE_SEGMENTED_IMPORT, parser.parse(namespaceSegmentedImportCode));
const namespaceSegmentedExportModule = new Module(FILENAMES.NAMESPACE_SEGMENTED_EXPORT, parser.parse(namespaceSegmentedExportCode));
const reExportAllModule = new Module(FILENAMES.RE_EXPORT_ALL, parser.parse(reExportAllCode));
const resourceImportModule = new Module(FILENAMES.RESOURCE_IMPORT, parser.parse(resourceImportCode));
const sideEffectImportModule = new Module(FILENAMES.SIDE_EFFECT_IMPORT, parser.parse(sideEffectImportCode));
const dynamicImportModule = new Module(FILENAMES.DYNAMIC_IMPORT, parser.parse(dynamicImportCode));
const classImportModule = new Module(FILENAMES.CLASS_IMPORT, parser.parse(classImportCode));
const mixedImportModule = new Module(FILENAMES.MIXED_IMPORT, parser.parse(mixedImportCode));
const aliasImportModule = new Module(FILENAMES.ALIAS_IMPORT, parser.parse(aliasImportCode));
const defaultImportModule = new Module(FILENAMES.DEFAULT_IMPORT, parser.parse(defaultImportCode));
const reExportModule = new Module(FILENAMES.RE_EXPORT, parser.parse(reExportCode));

export const MODULES =
{
    GREETING: greetingModule,
    ACCOUNT: accountModule,
    TRANSFER: transferModule,
    PAGE: pageModule,
    OUTSIDE: outsideModule,
    REPORT: reportModule,
    RUNTIME_IMPORT: runtimeImportModule,
    URL_IMPORT: urlImportModule,
    NAMESPACE_IMPORT: namespaceImportModule,
    NAMESPACE_SEGMENTED_IMPORT: namespaceSegmentedImportModule,
    NAMESPACE_SEGMENTED_EXPORT: namespaceSegmentedExportModule,
    RE_EXPORT_ALL: reExportAllModule,
    RESOURCE_IMPORT: resourceImportModule,
    SIDE_EFFECT_IMPORT: sideEffectImportModule,
    DYNAMIC_IMPORT: dynamicImportModule,
    CLASS_IMPORT: classImportModule,
    MIXED_IMPORT: mixedImportModule,
    ALIAS_IMPORT: aliasImportModule,
    DEFAULT_IMPORT: defaultImportModule,
    RE_EXPORT: reExportModule
};
