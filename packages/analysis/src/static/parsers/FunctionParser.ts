
import { ESBlock, ESFunction, ESArrowFunction, ESGeneratorFunction, ESParameter } from '../../model';

import { Group } from '../definitions/Group';
import { Indicator } from '../definitions/Indicator';
import { Operator } from '../definitions/Operator';
import { Scope } from '../definitions/Scope';

import ExpectedToken from '../errors/ExpectedToken';

import type TokenList from '../models/TokenList';

import type ParserContext from './ParserContext';

export default class FunctionParser
{
    readonly #context: ParserContext;

    constructor(context: ParserContext)
    {
        this.#context = context;
    }

    parseFunction(tokenList: TokenList, isAsync: boolean): ESFunction
    {
        // Starts after the function keyword

        let token = tokenList.current;
        let identifier: string | undefined = undefined;
        let isGenerator = false;

        if (token.hasValue(Indicator.GENERATOR))
        {
            isGenerator = true;

            token = tokenList.step(); // Read away the generator operator
        }

        if (this.#context.classifier.isIdentifier(token))
        {
            identifier = token.value;

            tokenList.step(); // Read away the function identifier
        }

        const parameters = this.#context.bindings.parseParameters(tokenList);

        token = tokenList.current;

        if (token.hasValue(Scope.OPEN) === false)
        {
            throw new ExpectedToken(Scope.OPEN, token.start);
        }

        const body = this.#context.code.parseBlock(tokenList);

        if (isGenerator)
        {
            return new ESGeneratorFunction(identifier, parameters, body, isAsync);
        }

        return new ESFunction(identifier, parameters, body, isAsync);
    }

    parseArrowFunction(tokenList: TokenList, isAsync: boolean): ESArrowFunction
    {
        const bindings = this.#context.bindings;

        let token = tokenList.current;
        let parameters: ESParameter[];

        if (token.hasValue(Group.OPEN))
        {
            parameters = bindings.parseParameters(tokenList);
        }
        else
        {
            const binding = bindings.parseBindingIdentifier(tokenList);
            const parameter = new ESParameter(binding, undefined);

            parameters = [parameter];
        }

        token = tokenList.current;

        if (token.hasValue(Operator.ARROW) === false)
        {
            throw new ExpectedToken(Operator.ARROW, token.start);
        }

        token = tokenList.step(); // Read away the arrow

        let body: ESBlock;

        if (token.hasValue(Scope.OPEN))
        {
            body = this.#context.code.parseBlock(tokenList);
        }
        else
        {
            const expression = this.#context.code.parseExpression(tokenList);

            body = new ESBlock(expression.code);
        }

        return new ESArrowFunction(parameters, body, isAsync);
    }
}
