
import { Parser } from '@jitar/analysis';

import { Module } from '../../../../src/source/module';

import { FILENAMES } from './filenames.fixture';

const parser = new Parser();

const greetCode = `
export default async function greet() {}
`;

const mathCode = `
export async function add() {}
async function subtract() {}
export { subtract as minus };
export class Calculator {}
`;

// Re-exports the members of its sibling modules
const indexCode = `
export { default as greet } from './greet.js';
export { add as sum } from './math.js';
`;

// Exports a member without a declaration, and re-exports from a non-existing module
const brokenCode = `
export { missing };
export { lost } from './missing.js';
`;

// Imports members from another folder and exports them again
const facadeCode = `
import greet from '../domain/greet.js';
import { sum } from '../domain/index.js';
export { greet, sum };
`;

// Exports an aliased import under another alias, and imports a member without exporting it
const aliasesCode = `
import { greet as hi } from '../domain/index.js';
import { add } from '../domain/math.js';
export { hi as hello };
`;

// Lives in the root folder, so it has no calling module path
const rootCode = `
export { greet } from './domain/index.js';
`;

// Exports a function that is not async
const syncCode = `
export function syncGreet() {}
`;

// Exports a member that is neither a function nor a class
const valuesCode = `
export const value = 1;
`;

// Index module of a folder with a default export
const shopIndexCode = `
export default async function order() {}
`;

// Has a filename that ends with index.js, but is not an index module
const shopReindexCode = `
export default async function reindex() {}
`;

// Anonymous default exports get a generated identifier from the parser
const reportCode = `
export default async function () {}
`;

const summaryCode = `
export default async function () {}
`;

const monthlyCode = `
export default async function () {}
`;

// Re-exports an anonymous default export under a name
const reportsIndexCode = `
export { default as monthly } from './monthly.js';
`;

// Re-exports a member from each other, so the member is never declared
const cycleFirstCode = `
export { looped } from './second.js';
`;

const cycleSecondCode = `
export { looped } from './first.js';
`;

// Imports a member from itself and exports it
const cycleSelfCode = `
import { itself } from './self.js';
export { itself };
`;

const greetModule =new Module(FILENAMES.GREET, parser.parse(greetCode));
const mathModule = new Module(FILENAMES.MATH, parser.parse(mathCode));
const indexModule = new Module(FILENAMES.INDEX, parser.parse(indexCode));
const brokenModule = new Module(FILENAMES.BROKEN, parser.parse(brokenCode));
const facadeModule = new Module(FILENAMES.FACADE, parser.parse(facadeCode));
const aliasesModule = new Module(FILENAMES.ALIASES, parser.parse(aliasesCode));
const rootModule = new Module(FILENAMES.ROOT, parser.parse(rootCode));
const syncModule = new Module(FILENAMES.SYNC, parser.parse(syncCode));
const valuesModule = new Module(FILENAMES.VALUES, parser.parse(valuesCode));
const shopIndexModule = new Module(FILENAMES.SHOP_INDEX, parser.parse(shopIndexCode));
const shopReindexModule = new Module(FILENAMES.SHOP_REINDEX, parser.parse(shopReindexCode));
const reportModule = new Module(FILENAMES.REPORT, parser.parse(reportCode));
const summaryModule = new Module(FILENAMES.SUMMARY, parser.parse(summaryCode));
const monthlyModule = new Module(FILENAMES.MONTHLY, parser.parse(monthlyCode));
const reportsIndexModule = new Module(FILENAMES.REPORTS_INDEX, parser.parse(reportsIndexCode));
const cycleFirstModule = new Module(FILENAMES.CYCLE_FIRST, parser.parse(cycleFirstCode));
const cycleSecondModule = new Module(FILENAMES.CYCLE_SECOND, parser.parse(cycleSecondCode));
const cycleSelfModule = new Module(FILENAMES.CYCLE_SELF, parser.parse(cycleSelfCode));

export const MODULES =
{
    GREET: greetModule,
    MATH: mathModule,
    INDEX: indexModule,
    BROKEN: brokenModule,
    FACADE: facadeModule,
    ALIASES: aliasesModule,
    ROOT: rootModule,
    SYNC: syncModule,
    VALUES: valuesModule,
    SHOP_INDEX: shopIndexModule,
    SHOP_REINDEX: shopReindexModule,
    REPORT: reportModule,
    SUMMARY: summaryModule,
    MONTHLY: monthlyModule,
    REPORTS_INDEX: reportsIndexModule,
    CYCLE_FIRST: cycleFirstModule,
    CYCLE_SECOND: cycleSecondModule,
    CYCLE_SELF: cycleSelfModule
};
