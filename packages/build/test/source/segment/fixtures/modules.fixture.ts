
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

const greetModule = new Module(FILENAMES.GREET, parser.parse(greetCode));
const mathModule = new Module(FILENAMES.MATH, parser.parse(mathCode));
const indexModule = new Module(FILENAMES.INDEX, parser.parse(indexCode));
const brokenModule = new Module(FILENAMES.BROKEN, parser.parse(brokenCode));
const facadeModule = new Module(FILENAMES.FACADE, parser.parse(facadeCode));
const aliasesModule = new Module(FILENAMES.ALIASES, parser.parse(aliasesCode));
const rootModule = new Module(FILENAMES.ROOT, parser.parse(rootCode));

export const MODULES =
{
    GREET: greetModule,
    MATH: mathModule,
    INDEX: indexModule,
    BROKEN: brokenModule,
    FACADE: facadeModule,
    ALIASES: aliasesModule,
    ROOT: rootModule
};
