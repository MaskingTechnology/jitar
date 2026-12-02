
import Token from './models/Token';
import { TokenType } from './definitions/TokenType';

const NO_TOKEN = new Token(TokenType.NONE, '', -1, 0);

export default class Coder
{
    readonly #tokens: Token[];

    constructor(tokens: Token[] = [])
    {
        this.#tokens = tokens;
    }

    get tokens() { return this.#tokens; }

    append(...tokens: Token[]): void
    {
        this.#tokens.push(...tokens);
    }

    merge(coder: Coder): void
    {
        this.append(...coder.tokens);
    }

    generate(): string
    {
        let code = '';
        
        for (let index = 0; index < this.#tokens.length; index++)
        {
            const previous = this.#tokens[index - 1] ?? NO_TOKEN;
            const current = this.#tokens[index];
            const next = this.#tokens[index + 1] ?? NO_TOKEN;
            
            const prefix = this.#getPrefix(index, previous, current);
            const postfix = this.#needsSpacingAfter(current, next) ? ' ' : '';

            code += `${prefix}${current.value}${postfix}`;
        }

        return code;
    }

    #getPrefix(index: number, previous: Token, current: Token): string
    {
        if (index > 0 && current.followsNewline)
        {
            // Keep the newline, because code without semicolons depends on it
            return '\n';
        }

        return this.#needsSpacingBefore(previous, current) ? ' ' : '';
    }

    #needsSpacingBefore(previous: Token, current: Token): boolean
    {
        if (current.isType(TokenType.KEYWORD) && this.#isTextType(previous))
        {
            return true;
        }
        else if (current.isType(TokenType.OPERATOR) && previous.isType(TokenType.OPERATOR))
        {
            return true;
        }
        else if (this.#isTextType(current) && this.#isTextType(previous))
        {
            // Words that aren't known keywords (e.g. delete, void) must stay separated
            return true;
        }
        else if (current.isType(TokenType.NUMBER) && previous.isType(TokenType.OPERATOR)
              && current.value.startsWith('-') && previous.value.endsWith('-'))
        {
            // Prevent creating a decrement operator (e.g. a - -1 => a--1)
            return true;
        }
        else if (previous.isType(TokenType.REGEX) && (current.isType(TokenType.KEYWORD) || this.#isTextType(current)))
        {
            // Prevent words being read as regex flags (e.g. /x/ instanceof => /x/instanceof)
            return true;
        }
        
        return false;
    }

    #needsSpacingAfter(current: Token, next: Token): boolean
    {
        return current.isType(TokenType.KEYWORD) && (next.isType(TokenType.KEYWORD) || this.#isTextType(next));
    }

    #isTextType(token: Token)
    {
        return token.isType(TokenType.IDENTIFIER)
            || token.isType(TokenType.BOOLEAN)
            || token.isType(TokenType.NOTHING)
            || token.isType(TokenType.NUMBER);
    }
}
