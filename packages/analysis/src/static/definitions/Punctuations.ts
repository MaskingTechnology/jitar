
const Punctuations =
{
    COMMA: ',',
    COLON: ':',
    SEMICOLON: ';',
    DOT: '.',
    QUESTION_MARK: '?',
    EXCLAMATION_MARK: '!',
    LEFT_PARENTHESIS: '(',
    RIGHT_PARENTHESIS: ')',
    LEFT_BRACKET: '[',
    RIGHT_BRACKET: ']',
    LEFT_BRACE: '{',
    RIGHT_BRACE: '}',
    SINGLE_QUOTE: '\'',
    DOUBLE_QUOTE: '"',
    BACKTICK: '`',
    UNDERSCORE: '_'
} as const;

type Punctuation = typeof Punctuations[keyof typeof Punctuations];

const PUNCTUATION_VALUES: string[] = Object.values(Punctuations);

function isPunctuation(value: string): boolean
{
    return PUNCTUATION_VALUES.includes(value);
}

export default Punctuations;
export type { Punctuation };
export { isPunctuation };
