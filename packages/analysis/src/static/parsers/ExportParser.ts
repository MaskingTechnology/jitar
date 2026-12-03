
import { ESExport, ESExportSpecifier, ExportKinds } from '../../model';

import { isCollectionOpen } from '../definitions/Collections';
import Groups from '../definitions/Groups';
import Indicators from '../definitions/Indicators';
import Keywords, { isDeclaration, isVariableDeclaration } from '../definitions/Keywords';
import Operators from '../definitions/Operators';
import Scopes from '../definitions/Scopes';
import TokenTypes from '../definitions/TokenTypes';

import Token from '../models/Token';
import type TokenList from '../models/TokenList';

import type ParserContext from './ParserContext';

const DEFAULT_IDENTIFIER = 'default';
const EXPORTED_PREFIX = '$_EXPORT';

export default class ExportParser
{
    readonly #context: ParserContext;

    constructor(context: ParserContext)
    {
        this.#context = context;
    }

    parse(tokenList: TokenList): ESExport
    {
        // Starts after the export keyword

        const token = tokenList.current;

        switch (token.value)
        {
            case Keywords.DEFAULT:
                tokenList.step(); // Read away the default keyword
                return this.#parseDefaultExport(tokenList);

            case Scopes.OPEN:
                return this.#parseMultiExport(tokenList);

            case Operators.MULTIPLY:
                return this.#parseNamespaceExport(tokenList);

            default:
                return this.#parseSingleExport(tokenList, false);
        }
    }

    #parseNamespaceExport(tokenList: TokenList): ESExport
    {
        // Covers both 'export * from' and 'export * as name from'

        let token = tokenList.step(); // Read away the * operator
        let exported: string | undefined = undefined;

        if (token.hasValue(Keywords.AS))
        {
            token = tokenList.step(); // Read away the AS keyword
            exported = token.value;

            tokenList.step(); // Read away the exported name
        }

        const from = this.#context.specifiers.parseSource(tokenList);

        const specifier = new ESExportSpecifier(ExportKinds.NAMESPACE, undefined, exported);

        return new ESExport([specifier], from);
    }

    #parseMultiExport(tokenList: TokenList): ESExport
    {
        const specifierParser = this.#context.specifiers;
        const specifiers = specifierParser.parseList(tokenList, (local, exported) => new ESExportSpecifier(ExportKinds.NAMED, local, exported));

        const from = tokenList.currentHasValue(Keywords.FROM)
            ? specifierParser.parseSource(tokenList)
            : undefined;

        return new ESExport(specifiers, from);
    }

    #parseDefaultExport(tokenList: TokenList): ESExport
    {
        if (this.#doesExportValue(tokenList))
        {
            // Values have no name, so they move to their own declaration
            // (e.g. export default 42 => export { $_EXPORT_15_16 as default }; const $_EXPORT_15_16 = 42)

            const identifier = this.#createIdentifier(tokenList.current);

            tokenList.insert(
                new Token(TokenTypes.KEYWORD, Keywords.CONST, 0, 0),
                new Token(TokenTypes.IDENTIFIER, identifier, 0, 0),
                new Token(TokenTypes.OPERATOR, Operators.ASSIGN, 0, 0)
            );
        }

        return this.#parseSingleExport(tokenList, true);
    }

    #parseSingleExport(tokenList: TokenList, isDefault: boolean): ESExport
    {
        const token = tokenList.current;

        if (token.hasValue(Keywords.ASYNC) || isDeclaration(token.value))
        {
            // The declaration stays in place, so it's parsed as the next statement
            return tokenList.peek(() => this.#parseDeclarationExport(tokenList, isDefault));
        }

        return this.#parseNameExport(tokenList, isDefault);
    }

    #parseDeclarationExport(tokenList: TokenList, isDefault: boolean): ESExport
    {
        if (tokenList.currentHasValue(Keywords.ASYNC))
        {
            tokenList.step(); // Read away the async keyword
        }

        const keyword = tokenList.current.value;

        if (isDeclaration(keyword) === false)
        {
            // Async used as a name (e.g. export default async)
            return this.#parseNameExport(tokenList, isDefault);
        }

        tokenList.step(); // Read away the declaration keyword

        if (isVariableDeclaration(keyword))
        {
            return this.#parseVariableExport(tokenList, isDefault);
        }

        if (tokenList.currentHasValue(Indicators.GENERATOR))
        {
            tokenList.step(); // Read away the generator indicator
        }

        const token = tokenList.current;

        if (this.#context.classifier.isIdentifier(token) === false)
        {
            // Anonymous functions and classes need an identifier (e.g. function() {}, class extends Parent {})

            const identifier = this.#createIdentifier(token);

            tokenList.insert(new Token(TokenTypes.IDENTIFIER, identifier, 0, 0));
        }

        return this.#parseNameExport(tokenList, isDefault);
    }

    #parseVariableExport(tokenList: TokenList, isDefault: boolean): ESExport
    {
        // Variable declarations export the identifiers of all their declarators,
        // including multiple declarators (let a, b) and destructuring (const { a, b } = obj)

        const specifiers = this.#context.variables.peekIdentifiers(tokenList)
            .map(identifier => this.#createSpecifier(identifier, isDefault));

        return new ESExport(specifiers, undefined);
    }

    #parseNameExport(tokenList: TokenList, isDefault: boolean): ESExport
    {
        const token = tokenList.current;
        const identifier = this.#context.classifier.isIdentifier(token) ? token.value : '';

        tokenList.step(); // Read away the name

        const specifier = this.#createSpecifier(identifier, isDefault);

        return new ESExport([specifier], undefined);
    }

    #doesExportValue(tokenList: TokenList): boolean
    {
        const classifier = this.#context.classifier;
        const current = tokenList.current;

        return classifier.isValue(current)
            || isCollectionOpen(current.value) // arrow functions, grouped expressions, objects and arrays
            || (classifier.isIdentifier(current) && tokenList.nextHasValue(Groups.OPEN)); // function call
    }

    #createSpecifier(identifier: string, isDefault: boolean): ESExportSpecifier
    {
        const exported = isDefault ? DEFAULT_IDENTIFIER : identifier;

        return new ESExportSpecifier(ExportKinds.NAMED, identifier, exported);
    }

    #createIdentifier(token: Token): string
    {
        return `${EXPORTED_PREFIX}_${token.start}_${token.end}`;
    }
}
