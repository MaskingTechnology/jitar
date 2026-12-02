
import { describe, expect, it } from 'vitest';

import { CODERS, TOKENS } from './fixtures';

describe('static/Coder', () =>
{
    describe('.tokens', () =>
    {
        it('should have no tokens when created without tokens', () =>
        {
            const tokens = CODERS.EMPTY.tokens;

            expect(tokens).toHaveLength(0);
        });

        it('should have the tokens it is created with', () =>
        {
            const tokens = CODERS.DECLARATION.tokens;

            expect(tokens).toEqual(TOKENS.DECLARATION);
        });
    });

    describe('.append(...tokens)', () =>
    {
        const coder = CODERS.APPEND_TARGET;

        it('should add the tokens to the end', () =>
        {
            coder.append(...TOKENS.KEYWORD_AFTER_KEYWORD);

            expect(coder.tokens).toEqual([...TOKENS.SINGLE, ...TOKENS.KEYWORD_AFTER_KEYWORD]);
        });
    });

    describe('.merge(coder)', () =>
    {
        const coder = CODERS.MERGE_TARGET;
        const source = CODERS.MERGE_SOURCE;

        it('should add the tokens of the other coder to the end', () =>
        {
            coder.merge(source);

            expect(coder.tokens).toEqual([...TOKENS.SINGLE, ...TOKENS.OTHER]);
            expect(source.tokens).toEqual(TOKENS.OTHER);
        });
    });

    describe('.generate()', () =>
    {
        it('should generate empty code without tokens', () =>
        {
            const code = CODERS.EMPTY.generate();

            expect(code).toBe('');
        });

        it('should only add spacing around keywords that need it', () =>
        {
            const code = CODERS.DECLARATION.generate();

            expect(code).toBe('const name=42;');
        });

        it('should add spacing around a keyword between identifiers', () =>
        {
            const code = CODERS.KEYWORD_BETWEEN_IDENTIFIERS.generate();

            expect(code).toBe('name instanceof Person');
        });

        it('should add spacing between keywords', () =>
        {
            const code = CODERS.KEYWORD_AFTER_KEYWORD.generate();

            expect(code).toBe('return this');
        });

        it('should add spacing between a keyword and a boolean or nothing value', () =>
        {
            const booleanCode = CODERS.KEYWORD_BEFORE_BOOLEAN.generate();
            const nothingCode = CODERS.KEYWORD_BEFORE_NOTHING.generate();

            expect(booleanCode).toBe('return true');
            expect(nothingCode).toBe('return null');
        });

        it('should not add spacing between a keyword and a literal or group', () =>
        {
            const literalCode = CODERS.KEYWORD_BEFORE_LITERAL.generate();
            const groupCode = CODERS.KEYWORD_BEFORE_GROUP.generate();

            expect(literalCode).toBe('return\'value\'');
            expect(groupCode).toBe('if(name)');
        });

        it('should add spacing between subsequent operators', () =>
        {
            const code = CODERS.OPERATOR_AFTER_OPERATOR.generate();

            expect(code).toBe('name+ !name');
        });

        it('should add spacing between subsequent words', () =>
        {
            const identifierCode = CODERS.IDENTIFIER_BEFORE_IDENTIFIER.generate();
            const numberCode = CODERS.IDENTIFIER_BEFORE_NUMBER.generate();

            expect(identifierCode).toBe('delete name');
            expect(numberCode).toBe('void 0');
        });

        it('should keep newlines between statements', () =>
        {
            const code = CODERS.NEWLINE_BETWEEN_STATEMENTS.generate();

            expect(code).toBe('const name=42\nreturn name');
        });

        it('should keep a newline after a keyword', () =>
        {
            const code = CODERS.NEWLINE_AFTER_KEYWORD.generate();

            // The newline after return must stay, otherwise the meaning of the code changes
            expect(code).toBe('return \nname');
        });

        it('should not start with a newline', () =>
        {
            const code = CODERS.NEWLINE_AT_START.generate();

            expect(code).toBe('name');
        });

        it('should add spacing between a subtract operator and a negative number', () =>
        {
            const subtractCode = CODERS.SUBTRACT_NEGATIVE_NUMBER.generate();
            const assignCode = CODERS.ASSIGN_NEGATIVE_NUMBER.generate();

            expect(subtractCode).toBe('name- -1');
            expect(assignCode).toBe('name=-1');
        });

        it('should add spacing between a regex and a keyword', () =>
        {
            const code = CODERS.REGEX_BEFORE_KEYWORD.generate();

            expect(code).toBe('/x/ instanceof Person');
        });
    });
});
