
import { ESClass, ESConstructor, ESField, ESGeneratorMethod, ESGetter, ESMethod, ESSetter, ESStaticBlock } from '../../model';
import type { ESBlock, ESClassElement } from '../../model';

import Dividers from '../definitions/Dividers';
import Groups from '../definitions/Groups';
import Indicators from '../definitions/Indicators';
import Keywords from '../definitions/Keywords';
import Operators from '../definitions/Operators';
import Scopes from '../definitions/Scopes';

import ExpectedToken from '../errors/ExpectedToken';
import UnexpectedParseResult from '../errors/UnexpectedParseResult';

import type TokenList from '../models/TokenList';

import type ParserContext from './ParserContext';

type ElementKey = { key: string, isPrivate: boolean };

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

        const identifier = this.#parseIdentifier(tokenList);
        const superClass = this.#parseSuperClass(tokenList);

        tokenList.expect(Scopes.OPEN);

        const elements = this.#parseElements(tokenList);

        return new ESClass(identifier, superClass, elements);
    }

    #parseIdentifier(tokenList: TokenList): string | undefined
    {
        const token = tokenList.current;

        if (token === undefined || this.#context.classifier.isIdentifier(token) === false)
        {
            // Anonymous class (e.g. class {} or class extends Parent {})
            return undefined;
        }

        tokenList.step(); // Read away the class identifier

        return token.value;
    }

    #parseSuperClass(tokenList: TokenList): string | undefined
    {
        if (tokenList.currentHasValue(Keywords.EXTENDS) === false)
        {
            return undefined;
        }

        tokenList.step(); // Read away the extends keyword

        this.#expectNotAtEnd(tokenList, 'a superclass');

        const superClass = tokenList.current.value;

        tokenList.step(); // Read away the superclass name

        return superClass;
    }

    #parseElements(tokenList: TokenList): ESClassElement[]
    {
        tokenList.step(); // Read away the scope open

        const elements = [];

        while (true)
        {
            this.#expectNotAtEnd(tokenList, Scopes.CLOSE); // The code ended before the class was closed

            const token = tokenList.current;

            if (token.hasValue(Scopes.CLOSE))
            {
                tokenList.step(); // Read away the scope close

                break;
            }

            if (token.hasValue(Dividers.TERMINATOR))
            {
                // Terminators are valid class elements without meaning (e.g. after a function valued field)

                tokenList.step(); // Read away the terminator

                continue;
            }

            elements.push(this.#parseElement(tokenList));
        }

        return elements;
    }

    #parseElement(tokenList: TokenList): ESClassElement
    {
        // Elements start with optional modifiers in a fixed order: static, async, get / set / constructor, *

        if (tokenList.currentHasValue(Keywords.STATIC) && tokenList.nextHasValue(Scopes.OPEN))
        {
            return this.#parseStaticBlock(tokenList);
        }

        const isStatic = this.#readModifier(tokenList, Keywords.STATIC);
        const isAsync = this.#readModifier(tokenList, Keywords.ASYNC);

        if (tokenList.currentHasValue(Keywords.CONSTRUCTOR))
        {
            return this.#parseConstructor(tokenList);
        }

        if (this.#readModifier(tokenList, Keywords.GET))
        {
            return this.#parseGetter(tokenList, isStatic);
        }

        if (this.#readModifier(tokenList, Keywords.SET))
        {
            return this.#parseSetter(tokenList, isStatic);
        }

        const isGenerator = this.#readModifier(tokenList, Indicators.GENERATOR);
        const elementKey = this.#parseElementKey(tokenList);

        if (isGenerator || tokenList.currentHasValue(Groups.OPEN))
        {
            return this.#parseMethod(tokenList, elementKey, isStatic, isAsync, isGenerator);
        }

        return this.#parseField(tokenList, elementKey, isStatic);
    }

    #readModifier(tokenList: TokenList, modifier: string): boolean
    {
        // Reads away the modifier when present. Modifier keywords can also be
        // used as element keys (e.g. get(key), set(key, value), static = 1).

        if (tokenList.currentHasValue(modifier) === false || this.#isUsedAsKey(tokenList))
        {
            return false;
        }

        tokenList.step(); // Read away the modifier

        return true;
    }

    #isUsedAsKey(tokenList: TokenList): boolean
    {
        const next = tokenList.next;

        return next === undefined
            || next.hasValue(Groups.OPEN)
            || next.hasValue(Operators.ASSIGN)
            || next.hasValue(Dividers.TERMINATOR)
            || next.hasValue(Scopes.CLOSE);
    }

    #parseElementKey(tokenList: TokenList): ElementKey
    {
        const isPrivate = tokenList.currentHasValue(Indicators.PRIVATE);

        if (isPrivate)
        {
            tokenList.step(); // Read away the private indicator
        }

        const key = tokenList.current.value;

        tokenList.step(); // Read away the key

        return { key, isPrivate };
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
        const { key, isPrivate } = this.#parseElementKey(tokenList);

        const parameters = this.#context.bindings.parseParameters(tokenList);

        if (parameters.length !== 0)
        {
            throw new UnexpectedParseResult('an empty parameter list');
        }

        const body = this.#parseBody(tokenList);

        return new ESGetter(key, isStatic, isPrivate, body);
    }

    #parseSetter(tokenList: TokenList, isStatic: boolean): ESSetter
    {
        const { key, isPrivate } = this.#parseElementKey(tokenList);

        const parameters = this.#context.bindings.parseParameters(tokenList);

        if (parameters.length !== 1)
        {
            throw new UnexpectedParseResult('exactly one setter parameter');
        }

        const body = this.#parseBody(tokenList);

        return new ESSetter(key, isStatic, isPrivate, parameters[0], body);
    }

    #parseMethod(tokenList: TokenList, elementKey: ElementKey, isStatic: boolean, isAsync: boolean, isGenerator: boolean): ESMethod
    {
        const { key, isPrivate } = elementKey;

        const parameters = this.#context.bindings.parseParameters(tokenList);
        const body = this.#parseBody(tokenList);

        if (isGenerator)
        {
            return new ESGeneratorMethod(key, isStatic, isPrivate, parameters, body, isAsync);
        }

        return new ESMethod(key, isStatic, isPrivate, parameters, body, isAsync);
    }

    #parseField(tokenList: TokenList, elementKey: ElementKey, isStatic: boolean): ESField
    {
        const { key, isPrivate } = elementKey;

        const initializer = this.#context.bindings.parseInitializer(tokenList);

        return new ESField(key, isStatic, isPrivate, initializer);
    }

    #parseBody(tokenList: TokenList): ESBlock
    {
        tokenList.expect(Scopes.OPEN);

        return this.#context.code.parseBlock(tokenList);
    }

    #expectNotAtEnd(tokenList: TokenList, expected: string): void
    {
        if (tokenList.eol)
        {
            throw new ExpectedToken(expected, tokenList.endPosition);
        }
    }
}
