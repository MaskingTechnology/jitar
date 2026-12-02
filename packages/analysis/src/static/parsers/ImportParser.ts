
import { ESDynamicImport, ESImport, ESImportSpecifier, ImportKinds } from '../../model';
import type { ESExpression } from '../../model';

import Dividers from '../definitions/Dividers';
import Groups from '../definitions/Groups';
import Lists from '../definitions/Lists';
import Operators from '../definitions/Operators';
import Scopes from '../definitions/Scopes';
import TokenTypes from '../definitions/TokenTypes';

import type Token from '../models/Token';
import type TokenList from '../models/TokenList';

import type ParserContext from './ParserContext';

const DEFAULT_IDENTIFIER = 'default';

export default class ImportParser
{
    readonly #context: ParserContext;

    constructor(context: ParserContext)
    {
        this.#context = context;
    }

    parse(tokenList: TokenList): ESImport | ESExpression
    {
        // Starts after the import keyword

        const token = tokenList.current;

        if (token.isType(TokenTypes.LITERAL))
        {
            // Side effect import (import 'module')

            const from = this.#context.specifiers.parseFrom(token.value);

            tokenList.step(); // Read away the source

            return new ESImport([], from);
        }
        else if (token.hasValue(Groups.OPEN))
        {
            if (this.#hasStaticSource(tokenList) === false)
            {
                // Dynamic imports with a computed source (e.g. import(path)) are expressions, including the import keyword
                return this.#context.code.parseExpression(tokenList, tokenList.previous);
            }

            return this.#parseDynamicImport(tokenList);
        }

        return this.#parseStaticImport(tokenList);
    }

    #parseStaticImport(tokenList: TokenList): ESImport
    {
        const specifierParser = this.#context.specifiers;
        const specifiers: ESImportSpecifier[] = [];

        let token = tokenList.current;

        if (this.#context.classifier.isIdentifier(token))
        {
            // Default import (import name from 'module'), optionally followed by other imports

            specifiers.push(new ESImportSpecifier(ImportKinds.DEFAULT, DEFAULT_IDENTIFIER, token.value));

            token = tokenList.step(); // Read away the local name
        }

        if (token.hasValue(Dividers.SEPARATOR))
        {
            token = tokenList.step(); // Read away the separator
        }

        if (token.hasValue(Operators.MULTIPLY))
        {
            // Namespace import, possibly after the default import (import name, * as all from 'module')

            const local = specifierParser.parseNamespaceName(tokenList);

            specifiers.push(new ESImportSpecifier(ImportKinds.NAMESPACE, undefined, local));

            token = tokenList.current;
        }

        if (token.hasValue(Scopes.OPEN))
        {
            const named = specifierParser.parseList(tokenList, (imported, local) => new ESImportSpecifier(ImportKinds.NAMED, imported, local));

            specifiers.push(...named);
        }

        const from = specifierParser.parseSource(tokenList);

        return new ESImport(specifiers, from);
    }

    #parseDynamicImport(tokenList: TokenList): ESDynamicImport
    {
        const token = tokenList.step(); // Read away the open group

        const from = this.#context.specifiers.parseFrom(token.value);

        const next = tokenList.step(2); // Read away the source and the close group

        if (this.#continuesStatement(next) === false)
        {
            return new ESDynamicImport(from);
        }

        // The result of the import is used (e.g. import('x').then(...))
        const chain = this.#context.code.parseExpression(tokenList);

        return new ESDynamicImport(from, chain);
    }

    #hasStaticSource(tokenList: TokenList): boolean
    {
        // Checks for a single static source between the group open and close: ('module')

        const source = tokenList.next;
        const close = tokenList.get(tokenList.position + 2);

        return source !== undefined
            && this.#isStaticSource(source)
            && close?.hasValue(Groups.CLOSE) === true;
    }

    #isStaticSource(source: Token): boolean
    {
        // Template literals with substitutions are computed, so they aren't static

        return source.isType(TokenTypes.LITERAL)
            && source.value.includes('${') === false;
    }

    #continuesStatement(next: Token | undefined): boolean
    {
        if (next === undefined
         || next.hasValue(Dividers.TERMINATOR)
         || next.hasValue(Scopes.CLOSE))
        {
            return false;
        }

        if (next.followsNewline)
        {
            // A new line only continues the statement with an operator (e.g. .then), call or index
            return next.isType(TokenTypes.OPERATOR)
                || next.hasValue(Groups.OPEN)
                || next.hasValue(Lists.OPEN);
        }

        return true;
    }
}
