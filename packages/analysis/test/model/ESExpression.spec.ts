
import { describe, expect, it } from 'vitest';

import { ESExpression } from '../../src/model';

import { EXPRESSIONS } from './fixtures';

const statementExpression = EXPRESSIONS.STATEMENT;
const objectExpression = EXPRESSIONS.OBJECT;

describe('model/ESExpression', () =>
{
    describe('.clone()', () =>
    {
        it('should clone the expression with its code', () =>
        {
            const clone = statementExpression.clone();

            expect(clone).toBeInstanceOf(ESExpression);
            expect(clone).not.toBe(statementExpression);
            expect(clone).toStrictEqual(statementExpression);
        });
    });

    describe('.toString(terminate)', () =>
    {
        it('should terminate the expression by default', () =>
        {
            const result = statementExpression.toString();

            expect(result).toBe('a + b;');
        });

        it('should terminate the expression when requested', () =>
        {
            const result = statementExpression.toString(true);

            expect(result).toBe('a + b;');
        });

        it('should not terminate the expression when not requested', () =>
        {
            const result = statementExpression.toString(false);

            expect(result).toBe('a + b');
        });

        it('should not terminate an expression ending with a closing brace', () =>
        {
            const result = objectExpression.toString(true);

            expect(result).toBe('{ a: 1 }');
        });
    });
});
