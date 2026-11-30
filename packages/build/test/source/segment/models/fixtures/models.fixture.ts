
import { type ESClass, type ESFunction, Parser } from '@jitar/analysis';

const parser = new Parser();

const accountCode = `
export async function getBalance(id) { return 0; }
export class Statement {}
`;

const accountModel = parser.parse(accountCode);

export const MODELS =
{
    GET_BALANCE: accountModel.getFunction('getBalance') as ESFunction,
    STATEMENT: accountModel.getClass('Statement') as ESClass
};
