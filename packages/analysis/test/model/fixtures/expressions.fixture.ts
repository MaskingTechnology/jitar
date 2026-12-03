
import { ESExpression } from '../../../src/model';

const statementExpression = new ESExpression('a + b');
const objectExpression = new ESExpression('{ a: 1 }');

export const EXPRESSIONS =
{
    STATEMENT: statementExpression,
    OBJECT: objectExpression // Ends with a closing brace, so it needs no terminator
};
