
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

const greetingModule = new Module(FILENAMES.GREETING, parser.parse(greetingCode));
const accountModule = new Module(FILENAMES.ACCOUNT, parser.parse(accountCode));
const transferModule = new Module(FILENAMES.TRANSFER, parser.parse(transferCode));
const pageModule = new Module(FILENAMES.PAGE, parser.parse(pageCode));
const outsideModule = new Module(FILENAMES.OUTSIDE, parser.parse(outsideCode));

export const MODULES =
{
    GREETING: greetingModule,
    ACCOUNT: accountModule,
    TRANSFER: transferModule,
    PAGE: pageModule,
    OUTSIDE: outsideModule
};
