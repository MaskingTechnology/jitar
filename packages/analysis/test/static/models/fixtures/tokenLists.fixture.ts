
import Lexer from '../../../../src/static/Lexer';

const lexer = new Lexer();

// Every list is used by a single test, because stepping through a list changes its position

export const TOKEN_LISTS =
{
    SKIP_NESTED: lexer.tokenize('(a, (b, c)) => d'),
    SKIP_UNCLOSED: lexer.tokenize('(a, (b, c)'),
    PEEK_AFTER: lexer.tokenize('(a, (b, c)) => d'),
    PEEK_AFTER_END: lexer.tokenize('(a, b)'),
    END_POSITION: lexer.tokenize('a'),
    END_POSITION_EMPTY: lexer.tokenize(''),
    HAS_VALUE: lexer.tokenize('a'),
    HAS_VALUE_END: lexer.tokenize(''),
    EXPECT_MATCH: lexer.tokenize('a {'),
    EXPECT_MISMATCH: lexer.tokenize('a {'),
    EXPECT_END: lexer.tokenize('a')
};
