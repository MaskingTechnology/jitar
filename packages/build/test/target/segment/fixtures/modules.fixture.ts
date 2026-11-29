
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

const formatCode = `
export function format(value) { return String(value); }
`;

const orderModule = new Module(FILENAMES.ORDER_MODULE, parser.parse(orderCode));
const reportModule = new Module(FILENAMES.REPORT_MODULE, parser.parse(reportCode));
const formatModule = new Module(FILENAMES.FORMAT_MODULE, parser.parse(formatCode));

export const MODULES =
{
    ORDER: orderModule,
    REPORT: reportModule,
    FORMAT: formatModule
};
