
import Token from '../../../src/static/models/Token';
import { TokenType } from '../../../src/static';

const constKeyword = new Token(TokenType.KEYWORD, 'const', 0, 4);
const returnKeyword = new Token(TokenType.KEYWORD, 'return', 0, 5);
const thisKeyword = new Token(TokenType.KEYWORD, 'this', 0, 3);
const instanceofKeyword = new Token(TokenType.KEYWORD, 'instanceof', 0, 9);
const ifKeyword = new Token(TokenType.KEYWORD, 'if', 0, 1);

const nameIdentifier = new Token(TokenType.IDENTIFIER, 'name', 0, 3);
const classIdentifier = new Token(TokenType.IDENTIFIER, 'Person', 0, 5);
const deleteIdentifier = new Token(TokenType.IDENTIFIER, 'delete', 0, 5);
const voidIdentifier = new Token(TokenType.IDENTIFIER, 'void', 0, 3);
const zeroNumber = new Token(TokenType.NUMBER, '0', 0, 0);
const negativeOneNumber = new Token(TokenType.NUMBER, '-1', 0, 1);
const subtractOperator = new Token(TokenType.OPERATOR, '-', 0, 0);
const xRegex = new Token(TokenType.REGEX, '/x/', 0, 2);
const returnNewlineKeyword = new Token(TokenType.KEYWORD, 'return', 0, 5, true);
const nameNewlineIdentifier = new Token(TokenType.IDENTIFIER, 'name', 0, 3, true);

const trueBoolean = new Token(TokenType.BOOLEAN, 'true', 0, 3);
const nullNothing = new Token(TokenType.NOTHING, 'null', 0, 3);
const fortyTwoNumber = new Token(TokenType.NUMBER, '42', 0, 1);
const valueLiteral = new Token(TokenType.LITERAL, '\'value\'', 0, 6);

const assignOperator = new Token(TokenType.OPERATOR, '=', 0, 0);
const addOperator = new Token(TokenType.OPERATOR, '+', 0, 0);
const notOperator = new Token(TokenType.OPERATOR, '!', 0, 0);

const groupOpen = new Token(TokenType.GROUP, '(', 0, 0);
const groupClose = new Token(TokenType.GROUP, ')', 0, 0);
const terminator = new Token(TokenType.DIVIDER, ';', 0, 0);

export const TOKENS =
{
    // const name = 42;
    DECLARATION: [constKeyword, nameIdentifier, assignOperator, fortyTwoNumber, terminator],

    // name instanceof Person
    KEYWORD_BETWEEN_IDENTIFIERS: [nameIdentifier, instanceofKeyword, classIdentifier],

    // return this
    KEYWORD_AFTER_KEYWORD: [returnKeyword, thisKeyword],

    // return true / return null
    KEYWORD_BEFORE_BOOLEAN: [returnKeyword, trueBoolean],
    KEYWORD_BEFORE_NOTHING: [returnKeyword, nullNothing],

    // return 'value'
    KEYWORD_BEFORE_LITERAL: [returnKeyword, valueLiteral],

    // if (name)
    KEYWORD_BEFORE_GROUP: [ifKeyword, groupOpen, nameIdentifier, groupClose],

    // name + !name
    OPERATOR_AFTER_OPERATOR: [nameIdentifier, addOperator, notOperator, nameIdentifier],

    // delete name
    IDENTIFIER_BEFORE_IDENTIFIER: [deleteIdentifier, nameIdentifier],

    // void 0
    IDENTIFIER_BEFORE_NUMBER: [voidIdentifier, zeroNumber],

    // name - -1 / name = -1
    SUBTRACT_NEGATIVE_NUMBER: [nameIdentifier, subtractOperator, negativeOneNumber],
    ASSIGN_NEGATIVE_NUMBER: [nameIdentifier, assignOperator, negativeOneNumber],

    // /x/ instanceof Person
    REGEX_BEFORE_KEYWORD: [xRegex, instanceofKeyword, classIdentifier],

    // const name = 42
    // return name
    NEWLINE_BETWEEN_STATEMENTS: [constKeyword, nameIdentifier, assignOperator, fortyTwoNumber, returnNewlineKeyword, nameIdentifier],

    // return
    // name
    NEWLINE_AFTER_KEYWORD: [returnKeyword, nameNewlineIdentifier],

    // (newline) name
    NEWLINE_AT_START: [nameNewlineIdentifier],

    // name
    SINGLE: [nameIdentifier],

    // Person
    OTHER: [classIdentifier]
};
