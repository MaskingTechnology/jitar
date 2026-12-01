
import { type ESClass, type ESFunction, Parser } from '@jitar/analysis';

const parser = new Parser();

const accountCode = `
export async function getBalance(id) { return 0; }
export async function getHistory(id) { return []; }
export class Statement {}
`;

const accountModel = parser.parse(accountCode);

export const MODELS =
{
    GET_BALANCE: accountModel.getFunction('getBalance') as ESFunction,
    GET_HISTORY: accountModel.getFunction('getHistory') as ESFunction,
    STATEMENT: accountModel.getClass('Statement') as ESClass
};
