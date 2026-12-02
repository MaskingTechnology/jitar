
import { describe, expect, it } from 'vitest';

import { Divider, Group, Keyword, List, Operator, Scope, TokenType, Lexer } from '../../src/static';

import { CODE } from './fixtures';

const lexer = new Lexer();

describe('static/Lexer', () =>
{
    describe('.tokenize(code)', () =>
    {
        it('should return no tokens for empty code', () =>
        {
            const tokens = lexer.tokenize(CODE.EMPTY);

            expect(tokens.size).toBe(0);
        });

        it('should distinguish value types', () =>
        {
            const tokens = lexer.tokenize(CODE.VALUES);

            expect(tokens.size).toBe(7);

            expect(tokens.get(0).type).toBe(TokenType.NUMBER);
            expect(tokens.get(0).value).toBe('42');

            expect(tokens.get(1).type).toBe(TokenType.IDENTIFIER);
            expect(tokens.get(1).value).toBe('hello');

            expect(tokens.get(2).type).toBe(TokenType.LITERAL);
            expect(tokens.get(2).value).toBe('"world"');

            expect(tokens.get(3).type).toBe(TokenType.BOOLEAN);
            expect(tokens.get(3).value).toBe('true');

            expect(tokens.get(4).type).toBe(TokenType.BOOLEAN);
            expect(tokens.get(4).value).toBe('false');

            expect(tokens.get(5).type).toBe(TokenType.NOTHING);
            expect(tokens.get(5).value).toBe('undefined');

            expect(tokens.get(6).type).toBe(TokenType.NOTHING);
            expect(tokens.get(6).value).toBe('null');
        });

        it('should separate operators', () =>
        {
            const tokens = lexer.tokenize(CODE.OPERATORS);

            expect(tokens.size).toBe(6);

            expect(tokens.get(0).type).toBe(TokenType.OPERATOR);
            expect(tokens.get(0).value).toBe(Operator.EQUAL_STRICT);

            expect(tokens.get(1).type).toBe(TokenType.OPERATOR);
            expect(tokens.get(1).value).toBe(Operator.EQUAL);

            expect(tokens.get(2).type).toBe(TokenType.OPERATOR);
            expect(tokens.get(2).value).toBe(Operator.NOT_EQUAL);

            expect(tokens.get(3).type).toBe(TokenType.OPERATOR);
            expect(tokens.get(3).value).toBe(Operator.ASSIGN_ADD);

            expect(tokens.get(4).type).toBe(TokenType.OPERATOR);
            expect(tokens.get(4).value).toBe(Operator.MULTIPLY);

            expect(tokens.get(5).type).toBe(TokenType.OPERATOR);
            expect(tokens.get(5).value).toBe(Operator.NOT_EQUAL);
        });

        it('should separate numbers from operations', () =>
        {
            const tokens = lexer.tokenize(CODE.NUMBERS);

            expect(tokens.size).toBe(6);

            expect(tokens.get(0).type).toBe(TokenType.NUMBER);
            expect(tokens.get(0).value).toBe('-12');

            expect(tokens.get(1).type).toBe(TokenType.OPERATOR);
            expect(tokens.get(1).value).toBe(Operator.SUBTRACT);

            expect(tokens.get(2).type).toBe(TokenType.NUMBER);
            expect(tokens.get(2).value).toBe('10');

            expect(tokens.get(3).type).toBe(TokenType.NUMBER);
            expect(tokens.get(3).value).toBe('12_345_678.90');

            expect(tokens.get(4).type).toBe(TokenType.NUMBER);
            expect(tokens.get(4).value).toBe('0x124_a4Bc');

            expect(tokens.get(5).type).toBe(TokenType.NUMBER);
            expect(tokens.get(5).value).toBe('0b11_0110');
        });

        it('should read a number with an exponent as a single token', () =>
        {
            const tokens = lexer.tokenize(CODE.EXPONENT);

            expect(tokens.size).toBe(1);

            expect(tokens.get(0).type).toBe(TokenType.NUMBER);
            expect(tokens.get(0).value).toBe('1e5');
        });

        it('should separate keywords from literals', () =>
        {
            const tokens = lexer.tokenize(CODE.LITERALS);

            expect(tokens.size).toBe(3);

            expect(tokens.get(0).type).toBe(TokenType.LITERAL);
            expect(tokens.get(0).value).toBe('`foo\\`ter`');

            expect(tokens.get(1).type).toBe(TokenType.LITERAL);
            expect(tokens.get(1).value).toBe('"bar\\"becue"');

            expect(tokens.get(2).type).toBe(TokenType.LITERAL);
            expect(tokens.get(2).value).toBe('\'baz\'');
        });

        it('should separate keywords from identifiers', () =>
        {
            const tokens = lexer.tokenize(CODE.KEYWORDS_IDENTIFIERS);

            expect(tokens.size).toBe(4);

            expect(tokens.get(0).type).toBe(TokenType.KEYWORD);
            expect(tokens.get(0).value).toBe(Keyword.CLASS);

            expect(tokens.get(1).type).toBe(TokenType.IDENTIFIER);
            expect(tokens.get(1).value).toBe('Foo');

            expect(tokens.get(2).type).toBe(TokenType.KEYWORD);
            expect(tokens.get(2).value).toBe(Keyword.FUNCTION);

            expect(tokens.get(3).type).toBe(TokenType.IDENTIFIER);
            expect(tokens.get(3).value).toBe('bar');
        });

        it('should separate the private indicator from its identifier', () =>
        {
            const tokens = lexer.tokenize(CODE.PRIVATE_MEMBER);

            expect(tokens.size).toBe(4);

            expect(tokens.get(0).type).toBe(TokenType.KEYWORD);
            expect(tokens.get(0).value).toBe(Keyword.THIS);

            expect(tokens.get(1).type).toBe(TokenType.OPERATOR);
            expect(tokens.get(1).value).toBe(Operator.CHAINING);

            expect(tokens.get(2).type).toBe(TokenType.INDICATOR);
            expect(tokens.get(2).value).toBe('#');

            expect(tokens.get(3).type).toBe(TokenType.IDENTIFIER);
            expect(tokens.get(3).value).toBe('name');
        });

        it('should skip whitespace', () =>
        {
            const tokens = lexer.tokenize(CODE.WHITESPACE);

            expect(tokens.size).toBe(5);

            expect(tokens.get(0).value).toBe(Keyword.CONST);
            expect(tokens.get(1).value).toBe('identifier');
            expect(tokens.get(2).value).toBe(Operator.ASSIGN);
            expect(tokens.get(3).value).toBe('"value"');
            expect(tokens.get(4).value).toBe(Divider.TERMINATOR);
        });

        it('should skip line comments', () =>
        {
            const tokens = lexer.tokenize(CODE.COMMENT_LINE);

            expect(tokens.size).toBe(2);

            expect(tokens.get(0).value).toBe(Keyword.CONST);
            expect(tokens.get(1).value).toBe('identifier');
        });

        it('should skip block comments', () =>
        {
            const tokens = lexer.tokenize(CODE.COMMENT_BLOCK);

            expect(tokens.size).toBe(2);

            expect(tokens.get(0).value).toBe(Keyword.CONST);
            expect(tokens.get(1).value).toBe('identifier');
        });

        it('should keep the start and end position of each token', () =>
        {
            const tokens = lexer.tokenize(CODE.POSITIONS);

            expect(tokens.size).toBe(3);

            expect(tokens.get(0).start).toBe(0);
            expect(tokens.get(0).end).toBe(4);

            expect(tokens.get(1).start).toBe(6);
            expect(tokens.get(1).end).toBe(9);
        });

        it('should use the same end position for a token at the end of the code', () =>
        {
            const tokens = lexer.tokenize(CODE.POSITIONS_AT_END);

            expect(tokens.size).toBe(5);

            // const name = 'value'
            expect(tokens.get(1).start).toBe(6);
            expect(tokens.get(1).end).toBe(9);

            expect(tokens.get(3).start).toBe(13);
            expect(tokens.get(3).end).toBe(19);

            // The last token: the number 42
            expect(tokens.get(4).start).toBe(21);
            expect(tokens.get(4).end).toBe(22);
        });

        it('should tokenize a division instead of a regex after an identifier', () =>
        {
            const tokens = lexer.tokenize(CODE.DIVISION);

            expect(tokens.size).toBe(5);

            expect(tokens.get(1).type).toBe(TokenType.OPERATOR);
            expect(tokens.get(1).value).toBe(Operator.DIVIDE);

            expect(tokens.get(3).type).toBe(TokenType.OPERATOR);
            expect(tokens.get(3).value).toBe(Operator.DIVIDE);
        });

        it('should tokenize a code statement', () =>
        {
            const tokens = lexer.tokenize(CODE.STATEMENT);

            expect(tokens.size).toBe(17);

            expect(tokens.get(0).type).toBe(TokenType.KEYWORD);
            expect(tokens.get(0).value).toBe(Keyword.CONST);

            expect(tokens.get(1).type).toBe(TokenType.IDENTIFIER);
            expect(tokens.get(1).value).toBe('identifier');

            expect(tokens.get(2).type).toBe(TokenType.OPERATOR);
            expect(tokens.get(2).value).toBe(Operator.ASSIGN);

            expect(tokens.get(3).type).toBe(TokenType.GROUP);
            expect(tokens.get(3).value).toBe(Group.OPEN);

            expect(tokens.get(4).type).toBe(TokenType.NUMBER);
            expect(tokens.get(4).value).toBe('12');

            expect(tokens.get(5).type).toBe(TokenType.OPERATOR);
            expect(tokens.get(5).value).toBe(Operator.GREATER_EQUAL);

            expect(tokens.get(6).type).toBe(TokenType.NUMBER);
            expect(tokens.get(6).value).toBe('3');

            expect(tokens.get(7).type).toBe(TokenType.GROUP);
            expect(tokens.get(7).value).toBe(Group.CLOSE);

            expect(tokens.get(8).type).toBe(TokenType.OPERATOR);
            expect(tokens.get(8).value).toBe(Operator.TERNARY);

            expect(tokens.get(9).type).toBe(TokenType.SCOPE);
            expect(tokens.get(9).value).toBe(Scope.OPEN);

            expect(tokens.get(10).type).toBe(TokenType.LITERAL);
            expect(tokens.get(10).value).toBe('\'foo\'');

            expect(tokens.get(11).type).toBe(TokenType.SCOPE);
            expect(tokens.get(11).value).toBe(Scope.CLOSE);

            expect(tokens.get(12).type).toBe(TokenType.DIVIDER);
            expect(tokens.get(12).value).toBe(Divider.SCOPE);

            expect(tokens.get(13).type).toBe(TokenType.LIST);
            expect(tokens.get(13).value).toBe(List.OPEN);

            expect(tokens.get(14).type).toBe(TokenType.LITERAL);
            expect(tokens.get(14).value).toBe('"bar"');

            expect(tokens.get(15).type).toBe(TokenType.LIST);
            expect(tokens.get(15).value).toBe(List.CLOSE);

            expect(tokens.get(16).type).toBe(TokenType.DIVIDER);
            expect(tokens.get(16).value).toBe(Divider.TERMINATOR);
        });

        it('should tokenize a regex statement', () =>
        {
            const tokens = lexer.tokenize(CODE.REGEX_STATEMENT);

            expect(tokens.size).toBe(9);

            expect(tokens.get(0).type).toBe(TokenType.KEYWORD);
            expect(tokens.get(0).value).toBe(Keyword.CONST);

            expect(tokens.get(1).type).toBe(TokenType.IDENTIFIER);
            expect(tokens.get(1).value).toBe('regex');

            expect(tokens.get(2).type).toBe(TokenType.OPERATOR);
            expect(tokens.get(2).value).toBe(Operator.ASSIGN);

            expect(tokens.get(3).type).toBe(TokenType.REGEX);
            expect(tokens.get(3).value).toBe('/[\\"][\'"]/g');

            expect(tokens.get(4).type).toBe(TokenType.OPERATOR);
            expect(tokens.get(4).value).toBe(Operator.CHAINING);

            expect(tokens.get(5).type).toBe(TokenType.IDENTIFIER);
            expect(tokens.get(5).value).toBe('test');

            expect(tokens.get(6).type).toBe(TokenType.GROUP);
            expect(tokens.get(6).value).toBe(Group.OPEN);

            expect(tokens.get(7).type).toBe(TokenType.LITERAL);
            expect(tokens.get(7).value).toBe('\'foo\'');

            expect(tokens.get(8).type).toBe(TokenType.GROUP);
            expect(tokens.get(8).value).toBe(Group.CLOSE);
        });

        it('should tokenize a regex with an escaped slash', () =>
        {
            const tokens = lexer.tokenize(CODE.REGEX_ESCAPED);

            expect(tokens.size).toBe(1);

            expect(tokens.get(0).type).toBe(TokenType.REGEX);
            expect(tokens.get(0).value).toBe('/a\\/b/');
        });

        it('should tokenize a regex array', () =>
        {
            const tokens = lexer.tokenize(CODE.REGEX_ARRAY);

            expect(tokens.size).toBe(5);

            expect(tokens.get(0).type).toBe(TokenType.LIST);
            expect(tokens.get(0).value).toBe(List.OPEN);

            expect(tokens.get(1).type).toBe(TokenType.REGEX);
            expect(tokens.get(1).value).toBe('/[\\"][\'"]/g');

            expect(tokens.get(2).type).toBe(TokenType.DIVIDER);
            expect(tokens.get(2).value).toBe(Divider.SEPARATOR);

            expect(tokens.get(3).type).toBe(TokenType.REGEX);
            expect(tokens.get(3).value).toBe('/Windows (?:NT|Phone) ([0-9.]+)/');

            expect(tokens.get(4).type).toBe(TokenType.LIST);
            expect(tokens.get(4).value).toBe(List.CLOSE);
        });

        it('should tokenize a regex object', () =>
        {
            const tokens = lexer.tokenize(CODE.REGEX_OBJECT);

            expect(tokens.size).toBe(5);

            expect(tokens.get(0).type).toBe(TokenType.SCOPE);
            expect(tokens.get(0).value).toBe(Scope.OPEN);

            expect(tokens.get(1).type).toBe(TokenType.IDENTIFIER);
            expect(tokens.get(1).value).toBe('test');

            expect(tokens.get(2).type).toBe(TokenType.DIVIDER);
            expect(tokens.get(2).value).toBe(Divider.SCOPE);

            expect(tokens.get(3).type).toBe(TokenType.REGEX);
            expect(tokens.get(3).value).toBe('/[\\"][\'"]/g');

            expect(tokens.get(4).type).toBe(TokenType.SCOPE);
            expect(tokens.get(4).value).toBe(Scope.CLOSE);
        });

        it('should tokenize a regex result', () =>
        {
            const tokens = lexer.tokenize(CODE.REGEX_RESULT);

            expect(tokens.size).toBe(3);

            expect(tokens.get(0).type).toBe(TokenType.KEYWORD);
            expect(tokens.get(0).value).toBe(Keyword.RETURN);

            expect(tokens.get(1).type).toBe(TokenType.REGEX);
            expect(tokens.get(1).value).toBe('/[\\"][\'"]/g');

            expect(tokens.get(2).type).toBe(TokenType.DIVIDER);
            expect(tokens.get(2).value).toBe(Divider.TERMINATOR);
        });

        it('should tokenize a regex argument', () =>
        {
            const tokens = lexer.tokenize(CODE.REGEX_ARGUMENT);

            expect(tokens.size).toBe(4);

            expect(tokens.get(0).type).toBe(TokenType.IDENTIFIER);
            expect(tokens.get(0).value).toBe('doSomething');

            expect(tokens.get(1).type).toBe(TokenType.GROUP);
            expect(tokens.get(1).value).toBe(Group.OPEN);

            expect(tokens.get(2).type).toBe(TokenType.REGEX);
            expect(tokens.get(2).value).toBe('/[\\"][\'"]/g');

            expect(tokens.get(3).type).toBe(TokenType.GROUP);
            expect(tokens.get(3).value).toBe(Group.CLOSE);
        });

        it('should tokenize minified code', () =>
        {
            const tokens = lexer.tokenize(CODE.MINIFIED);

            expect(tokens.size).toBe(6);

            expect(tokens.get(0).type).toBe(TokenType.KEYWORD);
            expect(tokens.get(0).value).toBe(Keyword.RETURN);

            expect(tokens.get(1).type).toBe(TokenType.LITERAL);
            expect(tokens.get(1).value).toBe('`foo`');

            expect(tokens.get(2).type).toBe(TokenType.DIVIDER);
            expect(tokens.get(2).value).toBe(Divider.TERMINATOR);

            expect(tokens.get(3).type).toBe(TokenType.IDENTIFIER);
            expect(tokens.get(3).value).toBe('identifier1');

            expect(tokens.get(4).type).toBe(TokenType.OPERATOR);
            expect(tokens.get(4).value).toBe(Operator.ASSIGN);

            expect(tokens.get(5).type).toBe(TokenType.IDENTIFIER);
            expect(tokens.get(5).value).toBe('identifier2');
        });

        it('should mark tokens that follow a newline', () =>
        {
            const tokens = lexer.tokenize(CODE.NEWLINES);

            expect(tokens.size).toBe(7);

            expect(tokens.get(0).followsNewline).toBe(false); // a
            expect(tokens.get(1).followsNewline).toBe(false); // b (space)
            expect(tokens.get(2).followsNewline).toBe(true); // c (newline)
            expect(tokens.get(3).followsNewline).toBe(true); // d (single line comment)
            expect(tokens.get(4).followsNewline).toBe(true); // e (multi line comment)
            expect(tokens.get(5).followsNewline).toBe(false); // f (inline comment)
            expect(tokens.get(6).followsNewline).toBe(true); // g (carriage return and newline)
        });

        it('should tokenize template literals with nested substitutions', () =>
        {
            const tokens = lexer.tokenize(CODE.NESTED_TEMPLATES);

            expect(tokens.size).toBe(3);

            expect(tokens.get(0).type).toBe(TokenType.LITERAL);
            expect(tokens.get(0).value).toBe('`${a ? `it\'s` : \'b\'}`');

            expect(tokens.get(1).type).toBe(TokenType.OPERATOR);
            expect(tokens.get(1).value).toBe(Operator.ADD);

            expect(tokens.get(2).type).toBe(TokenType.LITERAL);
            expect(tokens.get(2).value).toBe('`x${ { a: \'}\' }.a }y${`${1}`}`');
        });
    });
});
