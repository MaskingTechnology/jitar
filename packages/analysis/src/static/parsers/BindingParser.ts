
import {
    ESArrayBindingPattern, ESBindingElement, ESBindingIdentifier, ESBindingProperty, ESBindingRest, ESClass,
    ESExpression, ESFunction, ESObjectBindingPattern, ESParameter
} from '../../model';
import type { ESBindingPattern, ESInitializer, ObjectBindingProperty, RestArgument } from '../../model';

import Dividers from '../definitions/Dividers';
import Groups from '../definitions/Groups';
import Keywords from '../definitions/Keywords';
import Lists from '../definitions/Lists';
import Operators from '../definitions/Operators';
import Scopes from '../definitions/Scopes';

import ExpectedToken from '../errors/ExpectedToken';
import UnexpectedParseResult from '../errors/UnexpectedParseResult';

import type TokenList from '../models/TokenList';

import type ParserContext from './ParserContext';

export default class BindingParser
{
    readonly #context: ParserContext;

    constructor(context: ParserContext)
    {
        this.#context = context;
    }

    parseBinding(tokenList: TokenList): ESBindingPattern
    {
        const token = tokenList.current;

        if (token.hasValue(Operators.SPREAD))
        {
            return this.#parseBindingRest(tokenList);
        }

        return this.#parseBindingTarget(tokenList);
    }

    parseBindingIdentifier(tokenList: TokenList): ESBindingIdentifier
    {
        const token = tokenList.current;

        tokenList.step(); // Read away the identifier

        return new ESBindingIdentifier(token.value);
    }

    parseParameters(tokenList: TokenList): ESParameter[]
    {
        // Parameters are binding elements in a group: (a, b = 1, { c }, ...d)

        return this.#parseBindingElements(tokenList, Groups.CLOSE)
            .map(element => new ESParameter(element.binding, element.initializer));
    }

    parseInitializer(tokenList: TokenList): ESInitializer | undefined
    {
        let token = tokenList.current;

        if (token.hasValue(Operators.ASSIGN) === false)
        {
            if (token.hasValue(Dividers.TERMINATOR))
            {
                tokenList.step(); // Read away the terminator
            }

            return undefined;
        }

        token = tokenList.step(); // Read away the assignment operator

        if (token.hasValue(Keywords.IMPORT))
        {
            // A dynamic import as a value is an expression, only import statements are module dependencies
            return this.#context.code.parseExpression(tokenList);
        }

        const value = this.#context.statements.parseNext(tokenList, false);

        if (value === undefined
         || value instanceof ESExpression
         || value instanceof ESFunction
         || value instanceof ESClass)
        {
            return value;
        }

        throw new UnexpectedParseResult('an initializer');
    }

    #parseBindingTarget(tokenList: TokenList): RestArgument
    {
        const token = tokenList.current;

        if (token.hasValue(Lists.OPEN))
        {
            return this.#parseArrayBindingPattern(tokenList);
        }
        else if (token.hasValue(Scopes.OPEN))
        {
            return this.#parseObjectBindingPattern(tokenList);
        }

        return this.parseBindingIdentifier(tokenList);
    }

    #parseBindingRest(tokenList: TokenList): ESBindingRest
    {
        tokenList.step(); // Read away the spread operator

        const argument = this.#parseBindingTarget(tokenList);

        return new ESBindingRest(argument);
    }

    #parseArrayBindingPattern(tokenList: TokenList): ESArrayBindingPattern
    {
        const elements = this.#parseBindingElements(tokenList, Lists.CLOSE);

        return new ESArrayBindingPattern(elements);
    }

    #parseObjectBindingPattern(tokenList: TokenList): ESObjectBindingPattern
    {
        const properties = this.#parseBindingList(tokenList, Scopes.CLOSE, () => this.#parseObjectBindingProperty(tokenList));

        return new ESObjectBindingPattern(properties);
    }

    #parseObjectBindingProperty(tokenList: TokenList): ObjectBindingProperty
    {
        let token = tokenList.current;

        if (token.hasValue(Operators.SPREAD))
        {
            return this.#parseBindingRest(tokenList);
        }

        const key = token.value;

        token = tokenList.step(); // Read away the key

        if (token.hasValue(Dividers.SCOPE) === false)
        {
            // Shorthand property (e.g. { name } or { name = 'value' })

            const binding = new ESBindingIdentifier(key);
            const initializer = this.parseInitializer(tokenList);

            return new ESBindingProperty(key, new ESBindingElement(binding, initializer));
        }

        token = tokenList.step(); // Read away the colon

        if (token.hasValue(Scopes.OPEN) === false
         && token.hasValue(Lists.OPEN) === false
         && this.#context.classifier.isIdentifier(token) === false)
        {
            throw new ExpectedToken('an identifier', token.start);
        }

        // Renamed (e.g. { name: label }) or nested (e.g. { address: { city } }) property
        const binding = this.#parseBindingTarget(tokenList);
        const initializer = this.parseInitializer(tokenList);

        return new ESBindingProperty(key, new ESBindingElement(binding, initializer));
    }

    #parseBindingElements(tokenList: TokenList, closeId: string): ESBindingElement[]
    {
        return this.#parseBindingList(tokenList, closeId, () =>
        {
            const binding = this.parseBinding(tokenList);
            const initializer = this.parseInitializer(tokenList);

            return new ESBindingElement(binding, initializer);
        });
    }

    #parseBindingList<T>(tokenList: TokenList, closeId: string, parseItem: () => T): T[]
    {
        const items: T[] = [];

        tokenList.step(); // Read away the group open

        while (tokenList.notAtEnd())
        {
            const token = tokenList.current;

            if (token.hasValue(closeId))
            {
                // End of the list

                tokenList.step(); // Read away the group close

                break;
            }
            else if (token.hasValue(Dividers.SEPARATOR))
            {
                // End of an item

                tokenList.step(); // Read away the separator

                continue;
            }

            items.push(parseItem());
        }

        return items;
    }
}
