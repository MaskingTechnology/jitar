
import { ESExport, ESExportSpecifier, ExportKinds } from '../../model';

import Groups from '../definitions/Groups';
import Indicators from '../definitions/Indicators';
import Keywords, { isDeclaration } from '../definitions/Keywords';
import Lists from '../definitions/Lists';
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
                return this.#parseSingleExport(tokenList, true);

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

        let from: string | undefined = undefined;
        let token = tokenList.current;

        if (token?.hasValue(Keywords.FROM) === true)
        {
            token = tokenList.step(); // Read away the FROM keyword
            from = specifierParser.parseFrom(token.value);
        }

        tokenList.step(); // Read away the source

        return new ESExport(specifiers, from);
    }

    #parseSingleExport(tokenList: TokenList, isDefault: boolean): ESExport
    {
        if (isDefault && this.#doesExportValue(tokenList))
        {
            // Default exports of values need to move to their own declaration

            const token = tokenList.current;
            const identifier = this.#createIdentifier(token);

            tokenList.insert(
                new Token(TokenTypes.KEYWORD, Keywords.CONST, 0, 0),
                new Token(TokenTypes.IDENTIFIER, identifier, 0, 0),
                new Token(TokenTypes.OPERATOR, Operators.ASSIGN, 0, 0)
            );
        }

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
        let token = tokenList.current;

        if (token.hasValue(Keywords.ASYNC))
        {
            token = tokenList.step(); // Read away the async keyword
        }

        let declarationKeyword: string | undefined = undefined;

        if (isDeclaration(token.value))
        {
            declarationKeyword = token.value;

            token = tokenList.step(); // Read away the declaration keyword

            if (token.hasValue(Indicators.GENERATOR))
            {
                token = tokenList.step(); // Read away the generator indicator
            }
        }

        const isFunctionOrClass = declarationKeyword === Keywords.FUNCTION || declarationKeyword === Keywords.CLASS;
        const isVariable = declarationKeyword !== undefined && isFunctionOrClass === false;

        if (isVariable)
        {
            // Variable declarations export the identifiers of all their declarators,
            // including multiple declarators (let a, b) and destructuring (const { a, b } = obj)

            const specifiers = this.#context.variables.peekIdentifiers(tokenList)
                .map(identifier => new ESExportSpecifier(ExportKinds.NAMED, identifier, isDefault ? DEFAULT_IDENTIFIER : identifier));

            return new ESExport(specifiers, undefined);
        }

        if (isFunctionOrClass
         && (token.hasValue(Keywords.EXTENDS)
          || token.hasValue(Groups.OPEN)
          || token.hasValue(Scopes.OPEN)))
        {
            // Anonymous functions and class need an identifier

            const identifier = this.#createIdentifier(token);

            tokenList.insert(new Token(TokenTypes.IDENTIFIER, identifier, 0, 0));
        }

        return this.#parseNameExport(tokenList, isDefault);
    }

    #parseNameExport(tokenList: TokenList, isDefault: boolean): ESExport
    {
        let token = tokenList.current;

        const identifier = this.#context.classifier.isIdentifier(token) ? token.value : '';
        const exported = isDefault ? DEFAULT_IDENTIFIER : identifier;

        let from: string | undefined = undefined;

        token = tokenList.step(); // Read away the name

        if (token?.hasValue(Keywords.FROM) === true)
        {
            token = tokenList.step(); // Read away the FROM keyword
            from = this.#context.specifiers.parseFrom(token.value);
        }

        const specifier = new ESExportSpecifier(ExportKinds.NAMED, identifier, exported);

        return new ESExport([specifier], from);
    }

    #doesExportValue(tokenList: TokenList): boolean
    {
        const classifier = this.#context.classifier;
        const current = tokenList.current;

        if (classifier.isValue(current))
        {
            return true;
        }

        if (current.hasValue(Groups.OPEN)
         || current.hasValue(Scopes.OPEN)
         || current.hasValue(Lists.OPEN))
        {
            // Arrow functions, grouped expressions, objects and arrays
            return true;
        }

        const next = tokenList.next;

        return classifier.isIdentifier(current) && next?.hasValue(Groups.OPEN) === true; // function call
    }

    #createIdentifier(token: Token): string
    {
        return `${EXPORTED_PREFIX}_${token.start}_${token.end}`;
    }
}
