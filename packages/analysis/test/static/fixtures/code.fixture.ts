
export const CODE =
{
    EMPTY: '',
    VALUES: '42 hello "world" true false undefined null',
    OPERATORS: '=====!=+=*!=',
    NUMBERS: '-12-10 12_345_678.90 0x124_a4Bc 0b11_0110',
    EXPONENT: '1e5',
    LITERALS: '`foo\\`ter`"bar\\"becue"\'baz\'',
    KEYWORDS_IDENTIFIERS: 'class Foo function bar',
    PRIVATE_MEMBER: 'this.#name',
    WHITESPACE: 'const identifier\n=\t"value" ;',
    COMMENT_LINE: 'const // This is a comment\nidentifier',
    COMMENT_BLOCK: 'const /* This is a comment */ identifier',
    POSITIONS: 'const name;',
    POSITIONS_AT_END: 'const name = \'value\' 42',
    DIVISION: 'a / b / c',
    STATEMENT: 'const identifier = (12 >= 3) ? { \'foo\' } : [ "bar" ];',
    REGEX_STATEMENT: 'const regex = /[\\"][\'"]/g.test(\'foo\')',
    REGEX_ESCAPED: '/a\\/b/',
    REGEX_ARRAY: '[/[\\"][\'"]/g, /Windows (?:NT|Phone) ([0-9.]+)/]',
    REGEX_OBJECT: '{ test: /[\\"][\'"]/g }',
    REGEX_RESULT: 'return /[\\"][\'"]/g;',
    REGEX_ARGUMENT: 'doSomething(/[\\"][\'"]/g)',
    MINIFIED: 'return`foo`;identifier1=identifier2',
    NESTED_TEMPLATES: '`${a ? `it\'s` : \'b\'}` + `x${ { a: \'}\' }.a }y${`${1}`}`',
    NEWLINES:'a b\nc // comment\nd /* multi\nline */ e /* inline */ f\r\ng'
};
