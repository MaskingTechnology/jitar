
import { Parser } from '@jitar/analysis';

import { Module } from '../../../../src/source';

import { FILENAMES } from './filenames.fixture';

const parser = new Parser();

// Contains named, destructured and optional parameters
const orderCode = `
export async function placeOrder(customer, { items, total }, [first, second], notes = '') { return true; }
export async function cancelOrder(id) { return true; }
export class Receipt {}
`;

const reportCode = `
export async function getReport(id) { return {}; }
`;

// Contains a newer version of the getReport procedure
const reportV2Code = `
export async function getReport(id, format) { return {}; }
`;

const formatCode = `
export function format(value) { return String(value); }
`;

// Contains nested destructured, optional destructured and rest parameters
const searchCode = `
export async function search({ limit = 10 }, [[x, y]], ...options) { return []; }
`;

// Contains renamed and nested destructured properties
const renameCode = `
export async function rename({ name: label, address: { city }, tags: [first] = [] }) { return label; }
`;

const orderModule = new Module(FILENAMES.ORDER_MODULE, parser.parse(orderCode));
const reportModule = new Module(FILENAMES.REPORT_MODULE, parser.parse(reportCode));
const reportV2Module = new Module(FILENAMES.REPORT_V2_MODULE, parser.parse(reportV2Code));
const formatModule = new Module(FILENAMES.FORMAT_MODULE, parser.parse(formatCode));
const searchModule = new Module(FILENAMES.SEARCH_MODULE, parser.parse(searchCode));
const renameModule = new Module(FILENAMES.RENAME_MODULE, parser.parse(renameCode));

export const MODULES =
{
    ORDER: orderModule,
    REPORT: reportModule,
    REPORT_V2: reportV2Module,
    FORMAT: formatModule,
    SEARCH: searchModule,
    RENAME: renameModule
};
