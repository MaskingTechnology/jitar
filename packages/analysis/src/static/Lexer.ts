
import CharList from './models/CharList';
import Token from './models/Token';
import TokenList from './models/TokenList';

import { isBoolean } from './definitions/Booleans';
import Comments, { isComment } from './definitions/Comments';
import { isDivider } from './definitions/Dividers';
import { isEmpty, isNothing } from './definitions/Empties';
import Groups, { isGroup } from './definitions/Groups';
import { isKeyword } from './definitions/Keywords';
import Lists, { isList } from './definitions/Lists';
import Literals, { isLiteral } from './definitions/Literals';
import { isNumber, isHexadecimal, isBinary } from './definitions/Numbers';
import Operators, { isOperator } from './definitions/Operators';
import { isIndicator } from './definitions/Indicators';
import Punctuations from './definitions/Punctuations';
import Scopes, { isScope } from './definitions/Scopes';
import TokenTypes, { type TokenType } from './definitions/TokenTypes';
import Whitespaces, { isWhitespace } from './definitions/Whitespaces';

const ESCAPE_CHAR = '\\';
const SUBSTITUTION_START = '${';

const NON_CODE_TYPES: TokenType[] = [TokenTypes.WHITESPACE, TokenTypes.COMMENT];
const REGEX_PRECEDING_TYPES: TokenType[] = [TokenTypes.OPERATOR, TokenTypes.DIVIDER, TokenTypes.KEYWORD];
const REGEX_PRECEDING_VALUES: string[] = [Groups.OPEN, Lists.OPEN];

export default class Lexer
{
    tokenize(code: string): TokenList
    {
        const charList = new CharList(code);
        const tokens: Token[] = [];

        let last: Token | undefined = undefined;
        let followsNewline = false;

        while (charList.notAtEnd())
        {
            const token = this.#getNextToken(charList, last);

            if (token === undefined)
            {
                break;
            }
            else if (token.isType(TokenTypes.WHITESPACE) || token.isType(TokenTypes.COMMENT))
            {
                // Newlines are needed to keep the meaning of code without semicolons
                followsNewline = followsNewline || this.#containsNewline(token);

                charList.step(); // Skip the token

                continue;
            }

            tokens.push(followsNewline
                ? new Token(token.type, token.value, token.start, token.end, true)
                : token);

            followsNewline = false;

            if (this.#isCodeToken(token))
            {
                // We want to keep the last token that is an actual part of the code.
                // This is used to determine if a regex is a division or not.
                
                last = token;
            }

            charList.step();
        }

        return new TokenList(tokens, code);
    }

    #containsNewline(token: Token): boolean
    {
        if (token.isType(TokenTypes.COMMENT) && token.value.startsWith(Comments.SINGLE))
        {
            // Single line comments end with a newline, which is read as part of the comment
            return true;
        }

        return token.value.includes(Whitespaces.NEWLINE)
            || token.value.includes(Whitespaces.CARRIAGE_RETURN);
    }

    #isCodeToken(token: Token): boolean
    {
        return NON_CODE_TYPES.includes(token.type) === false;
    }

    #createToken(type: TokenType, value: string, start: number): Token
    {
        // The end is the position of the last character (inclusive). It's derived from the value,
        // because the cursor position differs for the last token in the code.
        const end = start + value.length - 1;

        return new Token(type, value, start, end);
    }

    #getNextToken(charList: CharList, lastToken: Token | undefined): Token | undefined
    {
        const char = charList.current;
        const start = charList.position;

        if (isWhitespace(char))
        {
            return this.#createToken(TokenTypes.WHITESPACE, char, start);
        }
        if (isComment(char + charList.next))
        {
            const value = this.#readComment(charList);
            const end = charList.position;

            return new Token(TokenTypes.COMMENT, value, start, end);
        }
        if (this.#startsRegex(char, lastToken))
        {
            const value = this.#readRegex(charList);

            return this.#createToken(TokenTypes.REGEX, value, start);
        }
        else if (this.#startsNumber(charList, lastToken))
        {
            const value = this.#readNumber(charList);

            return this.#createToken(TokenTypes.NUMBER, value, start);
        }
        else if (isLiteral(char))
        {
            const value = this.#readLiteral(charList);

            return this.#createToken(TokenTypes.LITERAL, value, start);
        }
        else if (isOperator(char))
        {
            const value = this.#readOperation(charList);

            return this.#createToken(TokenTypes.OPERATOR, value, start);
        }
        else if (isIndicator(char))
        {
            const value = this.#readOperation(charList);

            return this.#createToken(TokenTypes.INDICATOR, value, start);
        }
        else if (isDivider(char))
        {
            return this.#createToken(TokenTypes.DIVIDER, char, start);
        }
        else if (isGroup(char))
        {
            return this.#createToken(TokenTypes.GROUP, char, start);
        }
        else if (isScope(char))
        {
            return this.#createToken(TokenTypes.SCOPE, char, start);
        }
        else if (isList(char))
        {
            return this.#createToken(TokenTypes.LIST, char, start);
        }
        else if (isEmpty(char))
        {
            return undefined;
        }

        const value = this.#readIdentifier(charList);

        if (isKeyword(value))
        {
            return this.#createToken(TokenTypes.KEYWORD, value, start);
        }
        else if (isBoolean(value))
        {
            return this.#createToken(TokenTypes.BOOLEAN, value, start);
        }
        else if (isNothing(value))
        {
            return this.#createToken(TokenTypes.NOTHING, value, start);
        }
        
        return this.#createToken(TokenTypes.IDENTIFIER, value, start);
    }

    #readComment(charList: CharList): string
    {
        // Comments are parsed including the start (and optional end) characters.
        // This makes it clear what type of comment it is.

        const identifier = charList.current + charList.next;
        const isMulti = identifier === Comments.MULTI_START;
        const terminator = isMulti ? Comments.MULTI_END : Whitespaces.NEWLINE;

        let value = isMulti ? Comments.MULTI_START : Comments.SINGLE;

        charList.step(2);

        while (charList.notAtEnd())
        {
            const char = charList.current;
            const check = isMulti ? char + charList.next : char;

            if (check === terminator)
            {
                charList.step(terminator.length - 1);

                break;
            }

            value += char;

            charList.step();
        }

        return isMulti ? value + Comments.MULTI_END : value.trim();
    }

    #startsRegex(char: string, lastToken: Token | undefined): boolean
    {
        // We 'parse' a regex in the lexer to avoid conflicts with literal values.
        // For example, the regex /['"]/g will be parsed as an incorrect literal.
        // This works great for now, but might change in the future if needed.

        if (char !== Operators.DIVIDE)
        {
            return false;
        }
        else if (lastToken === undefined)
        {
            // The code starts with a regex.
            return true;
        }

        // A regex can only be preceded by an operator, divider, keyword or placed in a group / list.
        return REGEX_PRECEDING_TYPES.includes(lastToken.type)
            || REGEX_PRECEDING_VALUES.includes(lastToken.value);
    }

    #endsRegex(char: string): boolean
    {
        // A regex can only be followed by an identifier.
        // The dot is added to this situation because we treat it as an identifier.
        // This simplifies the whole parsing process, but is important here.

        return isWhitespace(char)
            || char === Punctuations.DOT
            || this.#isIdentifier(char) === false;
    }

    #readRegex(charList: CharList): string
    {
        // A regex is parsed including the start character.

        let value = charList.current;
        let closed = false;

        charList.step();

        while (charList.notAtEnd())
        {
            const current = charList.current;
            const previous = charList.previous;

            if (current === Operators.DIVIDE && previous !== ESCAPE_CHAR)
            {
                closed = true;
            }
            else if (closed === true && this.#endsRegex(current))
            {
                charList.stepBack();

                break;
            }

            value += current;

            charList.step();
        }

        return value;
    }

    #startsNumber(charList: CharList, lastToken: Token | undefined): boolean
    {
        const current = charList.current;
        const next = charList.next;

        if (isNumber(current))
        {
            return true;
        }

        if (current !== Operators.SUBTRACT)
        {
            return false;
        }

        if (lastToken?.isType(TokenTypes.NUMBER) === true)
        {
            return false;
        }

        return isNumber(next);
    }

    #endsNumber(char: string, hexadecimal: boolean, binary: boolean): boolean
    {
        if (hexadecimal)
        {
            return isHexadecimal(char) === false
                && char !== Punctuations.UNDERSCORE;
        }

        if (binary)
        {
            return isBinary(char) === false
                && char !== Punctuations.UNDERSCORE;
        }

        return isNumber(char) === false
            && char !== Punctuations.DOT
            && char !== Punctuations.UNDERSCORE
            && char !== 'e';
    }

    #readNumber(charList: CharList): string
    {
        let value = charList.current;

        if (value === Operators.SUBTRACT)
        {
            value += charList.step();
        }

        charList.step();

        const hexadecimal = charList.current === 'x';
        const binary = charList.current === 'b';

        if (hexadecimal || binary)
        {
            value += charList.current;

            charList.step();
        }

        while (charList.notAtEnd())
        {
            const char = charList.current;

            if (this.#endsNumber(char, hexadecimal, binary))
            {
                charList.stepBack();

                break;
            }

            value += char;

            charList.step();
        }

        return value;
    }

    #readLiteral(charList: CharList): string
    {
        // Literals are parsed including the start and end characters.
        // This makes it clear what type of literal it is.

        const identifier = charList.current;

        let value = identifier;
        let escaped = false;

        charList.step();

        while (charList.notAtEnd())
        {
            const char = charList.current;

            if (escaped === false)
            {
                if (char === identifier)
                {
                    value += char;

                    break;
                }
                else if (char === ESCAPE_CHAR)
                {
                    escaped = true;
                }
                else if (identifier === Literals.BACKTICK && char + charList.next === SUBSTITUTION_START)
                {
                    value += this.#readSubstitution(charList);

                    charList.step(); // Read away the substitution end

                    continue;
                }
            }
            else
            {
                escaped = false;
            }

            value += char;

            charList.step();
        }

        return value;
    }

    #readSubstitution(charList: CharList): string
    {
        // Substitutions in template literals can contain any expression,
        // including braces, quotes and nested template literals.
        // The substitution ends at the matching closing brace.

        let value = SUBSTITUTION_START;
        let depth = 1;

        charList.step(2); // Read away the substitution start

        while (charList.notAtEnd())
        {
            const char = charList.current;

            if (isLiteral(char))
            {
                value += this.#readLiteral(charList);
            }
            else if (char === Scopes.OPEN)
            {
                depth++;

                value += char;
            }
            else if (char === Scopes.CLOSE)
            {
                depth--;

                value += char;

                if (depth === 0)
                {
                    break;
                }
            }
            else
            {
                value += char;
            }

            charList.step();
        }

        return value;
    }

    #isIdentifier(char: string): boolean
    {
        // Values like numbers, booleans, null, etc. are parsed as literals.
        // This is because they don't have any meaning in the analysis context.

        const isOther = isEmpty(char)
                     || isWhitespace(char)
                     || isOperator(char)
                     || isLiteral(char)
                     || isDivider(char)
                     || isGroup(char)
                     || isScope(char)
                     || isList(char);

        return isOther === false;
    }

    #readIdentifier(charList: CharList): string
    {
        let value = '';

        while (charList.notAtEnd())
        {
            const char = charList.current;

            if (this.#isIdentifier(char) === false)
            {
                charList.stepBack();

                break;
            }

            value += char;

            charList.step();
        }

        return value;
    }

    #readOperation(charList: CharList): string
    {
        let value = charList.current;

        charList.step();

        while (charList.notAtEnd())
        {
            const char = charList.current;

            if (isOperator(char) === false || isOperator(value + char) === false)
            {
                charList.stepBack();

                break;
            }

            value += char;

            charList.step();
        }

        return value;
    }
}
