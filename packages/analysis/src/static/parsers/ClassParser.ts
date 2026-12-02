
import type { ESBlock, ESClassElement } from '../../model';
import { ESClass, ESField, ESMethod, ESGeneratorMethod, ESConstructor, ESGetter, ESSetter, ESStaticBlock } from '../../model';

import Dividers from '../definitions/Dividers';
import Groups from '../definitions/Groups';
import Keywords from '../definitions/Keywords';
import Indicators from '../definitions/Indicators';
import Operators from '../definitions/Operators';
import Scopes from '../definitions/Scopes';

import ExpectedToken from '../errors/ExpectedToken';
import UnexpectedParseResult from '../errors/UnexpectedParseResult';

import type Token from '../models/Token';
import type TokenList from '../models/TokenList';

import type ParserContext from './ParserContext';

export default class ClassParser
{
    readonly #context: ParserContext;

    constructor(context: ParserContext)
    {
        this.#context = context;
    }

    parse(tokenList: TokenList): ESClass
    {
        // Starts after the class keyword

        this.#expectNotAtEnd(tokenList, Scopes.OPEN);

        let token = tokenList.current;

        let identifier: string | undefined = undefined;
        let superClass: string | undefined = undefined;

        if (this.#context.classifier.isIdentifier(token))
        {
            identifier = token.value;

            token = tokenList.step(); // Read away the class identifier

            this.#expectNotAtEnd(tokenList, Scopes.OPEN);
        }

        if (token.hasValue(Keywords.EXTENDS))
        {
            token = tokenList.step(); // Read away the extends keyword

            this.#expectNotAtEnd(tokenList, 'a superclass');

            superClass = token.value;

            token = tokenList.step(); // Read away the extends name

            this.#expectNotAtEnd(tokenList, Scopes.OPEN);
        }

        if (token.hasValue(Scopes.OPEN) === false)
        {
            throw new ExpectedToken(Scopes.OPEN, token.start);
        }

        const elements = this.#parseElements(tokenList);

        return new ESClass(identifier, superClass, elements);
    }

    #parseElements(tokenList: TokenList): ESClassElement[]
    {
        let token = tokenList.step(); // Read away the scope open

        const elements = [];

        while (true)
        {
            this.#expectNotAtEnd(tokenList, Scopes.CLOSE); // The code ended before the class was closed

            if (token.hasValue(Scopes.CLOSE))
            {
                tokenList.step(); // Read away the scope close

                break;
            }

            if (token.hasValue(Dividers.TERMINATOR))
            {
                // Terminators are valid class elements without meaning (e.g. after a function valued field)

                token = tokenList.step(); // Read away the terminator

                continue;
            }

            const element = this.#parseElement(tokenList);

            elements.push(element);

            token = tokenList.current;
        }

        return elements;
    }

    #parseElement(tokenList: TokenList): ESClassElement
    {
        let token = tokenList.current;

        let isStatic = false;
        let isPrivate = false;
        let isAsync = false;

        while (tokenList.notAtEnd())
        {
            if (token.hasValue(Indicators.PRIVATE))
            {
                isPrivate = true;
            }
            else if (this.#isModifier(token) && this.#isElementName(tokenList))
            {
                // Modifier keywords can also be used as element names (e.g. get(key), set(key, value))
                break;
            }
            else if (token.hasValue(Keywords.STATIC) && tokenList.next?.hasValue(Scopes.OPEN) === true)
            {
                return this.#parseStaticBlock(tokenList);
            }
            else if (token.hasValue(Keywords.STATIC))
            {
                isStatic = true;
            }
            else if (token.hasValue(Keywords.ASYNC))
            {
                isAsync = true;
            }
            else if (token.hasValue(Keywords.CONSTRUCTOR))
            {
                return this.#parseConstructor(tokenList);
            }
            else if (token.hasValue(Keywords.GET))
            {
                return this.#parseGetter(tokenList, isStatic);
            }
            else if (token.hasValue(Keywords.SET))
            {
                return this.#parseSetter(tokenList, isStatic);
            }
            else if (token.hasValue(Indicators.GENERATOR))
            {
                token = tokenList.step(); // Read away the generator indicator

                if (token.hasValue(Indicators.PRIVATE))
                {
                    isPrivate = true;

                    tokenList.step(); // Read away the private indicator
                }

                return this.#parseMethod(tokenList, isStatic, isPrivate, isAsync, true);
            }
            else
            {
                break;
            }

            token = tokenList.step();
        }

        const nextToken = tokenList.next;

        return nextToken.hasValue(Groups.OPEN)
            ? this.#parseMethod(tokenList, isStatic, isPrivate, isAsync, false)
            : this.#parseField(tokenList, isStatic, isPrivate);
    }

    #isModifier(token: Token): boolean
    {
        return token.hasValue(Keywords.STATIC)
            || token.hasValue(Keywords.ASYNC)
            || token.hasValue(Keywords.GET)
            || token.hasValue(Keywords.SET);
    }

    #isElementName(tokenList: TokenList): boolean
    {
        const next = tokenList.next;

        return next === undefined
            || next.hasValue(Groups.OPEN)
            || next.hasValue(Operators.ASSIGN)
            || next.hasValue(Dividers.TERMINATOR)
            || next.hasValue(Scopes.CLOSE);
    }

    #parseStaticBlock(tokenList: TokenList): ESStaticBlock
    {
        tokenList.step(); // Read away the static keyword

        const body = this.#context.code.parseBlock(tokenList);

        return new ESStaticBlock(body);
    }

    #parseConstructor(tokenList: TokenList): ESConstructor
    {
        tokenList.step(); // Read away the constructor keyword

        const parameters = this.#context.bindings.parseParameters(tokenList);
        const body = this.#parseBody(tokenList);

        return new ESConstructor(parameters, body);
    }

    #parseGetter(tokenList: TokenList, isStatic: boolean): ESGetter
    {
        let isPrivate = false;

        let token = tokenList.step(); // Read away the get keyword

        if (token.hasValue(Indicators.PRIVATE))
        {
            isPrivate = true;

            token = tokenList.step(); // Read away the private indicator
        }

        const identifier = token.value;

        tokenList.step(); // Read away the identifier

        const parameters = this.#context.bindings.parseParameters(tokenList);

        if (parameters.length !== 0)
        {
            throw new UnexpectedParseResult('an empty parameter list');
        }

        const body = this.#parseBody(tokenList);

        return new ESGetter(identifier, isStatic, isPrivate, body);
    }

    #parseSetter(tokenList: TokenList, isStatic: boolean): ESSetter
    {
        let isPrivate = false;

        let token = tokenList.step(); // Read away the set keyword

        if (token.hasValue(Indicators.PRIVATE))
        {
            isPrivate = true;

            token = tokenList.step(); // Read away the private indicator
        }

        const identifier = token.value;

        tokenList.step(); // Read away the identifier

        const parameters = this.#context.bindings.parseParameters(tokenList);

        if (parameters.length !== 1)
        {
            throw new UnexpectedParseResult('exactly one setter parameter');
        }

        const body = this.#parseBody(tokenList);

        return new ESSetter(identifier, isStatic, isPrivate, parameters[0], body);
    }

    #parseMethod(tokenList: TokenList, isStatic: boolean, isPrivate: boolean, isAsync: boolean, isGenerator: boolean): ESMethod
    {
        const identifier = tokenList.current.value;

        tokenList.step(); // Read away the identifier

        const parameters = this.#context.bindings.parseParameters(tokenList);
        const body = this.#parseBody(tokenList);

        if (isGenerator)
        {
            return new ESGeneratorMethod(identifier, isStatic, isPrivate, parameters, body, isAsync);
        }

        return new ESMethod(identifier, isStatic, isPrivate, parameters, body, isAsync);
    }

    #parseField(tokenList: TokenList, isStatic: boolean, isPrivate: boolean): ESField
    {
        const identifier = tokenList.current.value;

        tokenList.step(); // Read away the name

        const initializer = this.#context.bindings.parseInitializer(tokenList);

        return new ESField(identifier, isStatic, isPrivate, initializer);
    }

    #parseBody(tokenList: TokenList): ESBlock
    {
        const token = tokenList.current;

        if (token.hasValue(Scopes.OPEN) === false)
        {
            throw new ExpectedToken(Scopes.OPEN, token.start);
        }

        return this.#context.code.parseBlock(tokenList);
    }

    #expectNotAtEnd(tokenList: TokenList, expected: string): void
    {
        if (tokenList.eol)
        {
            throw new ExpectedToken(expected, this.#getEndPosition(tokenList));
        }
    }

    #getEndPosition(tokenList: TokenList): number
    {
        // The position directly after the last token
        const last = tokenList.get(tokenList.size - 1);

        return last !== undefined ? last.end + 1 : 0;
    }
}
