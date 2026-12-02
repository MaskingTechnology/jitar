
import { ESExport, ESExportSpecifier } from '../../model';

import { Group } from '../definitions/Group';
import { Indicator } from '../definitions/Indicator';
import { Keyword, isDeclaration } from '../definitions/Keyword';
import { List } from '../definitions/List';
import { Operator } from '../definitions/Operator';
import { Scope } from '../definitions/Scope';
import { TokenType } from '../definitions/TokenType';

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
            case Keyword.DEFAULT:
                tokenList.step(); // Read away the default keyword
                return this.#parseSingleExport(tokenList, true);

            case Scope.OPEN:
                return this.#parseMultiExport(tokenList);

            case Operator.MULTIPLY:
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

        if (token.hasValue(Keyword.AS))
        {
            token = tokenList.step(); // Read away the AS keyword
            exported = token.value;

            tokenList.step(); // Read away the exported name
        }

        const from = this.#context.specifiers.parseSource(tokenList);

        const specifier = new ESExportSpecifier('namespace', undefined, exported);

        return new ESExport([specifier], from);
    }

    #parseMultiExport(tokenList: TokenList): ESExport
    {
        const specifierParser = this.#context.specifiers;
        const specifiers = specifierParser.parseList(tokenList, (local, exported) => new ESExportSpecifier('named', local, exported));

        let from: string | undefined = undefined;
        let token = tokenList.current;

        if (token?.hasValue(Keyword.FROM))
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
                new Token(TokenType.KEYWORD, Keyword.CONST, 0, 0),
                new Token(TokenType.IDENTIFIER, identifier, 0, 0),
                new Token(TokenType.OPERATOR, Operator.ASSIGN, 0, 0)
            );
        }

        const token = tokenList.current;

        if (token.hasValue(Keyword.ASYNC) || isDeclaration(token.value))
        {
            // The declaration stays in place, so it's parsed as the next statement
            return tokenList.peek(() => this.#parseDeclarationExport(tokenList, isDefault));
        }

        return this.#parseNameExport(tokenList, isDefault);
    }

    #parseDeclarationExport(tokenList: TokenList, isDefault: boolean): ESExport
    {
        let token = tokenList.current;

        if (token.hasValue(Keyword.ASYNC))
        {
            token = tokenList.step(); // Read away the async keyword
        }

        let declarationKeyword: string | undefined = undefined;

        if (isDeclaration(token.value))
        {
            declarationKeyword = token.value;

            token = tokenList.step(); // Read away the declaration keyword

            if (token.hasValue(Indicator.GENERATOR))
            {
                token = tokenList.step(); // Read away the generator indicator
            }
        }

        const isFunctionOrClass = declarationKeyword === Keyword.FUNCTION || declarationKeyword === Keyword.CLASS;
        const isVariable = declarationKeyword !== undefined && isFunctionOrClass === false;

        if (isVariable)
        {
            // Variable declarations export the identifiers of all their declarators,
            // including multiple declarators (let a, b) and destructuring (const { a, b } = obj)

            const specifiers = this.#context.variables.peekIdentifiers(tokenList)
                .map(identifier => new ESExportSpecifier('named', identifier, isDefault ? DEFAULT_IDENTIFIER : identifier));

            return new ESExport(specifiers, undefined);
        }

        if (isFunctionOrClass
         && (token.hasValue(Keyword.EXTENDS)
          || token.hasValue(Group.OPEN)
          || token.hasValue(Scope.OPEN)))
        {
            // Anonymous functions and class need an identifier

            const identifier = this.#createIdentifier(token);

            tokenList.insert(new Token(TokenType.IDENTIFIER, identifier, 0, 0));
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

        if (token?.hasValue(Keyword.FROM))
        {
            token = tokenList.step(); // Read away the FROM keyword
            from = this.#context.specifiers.parseFrom(token.value);
        }

        const specifier = new ESExportSpecifier('named', identifier, exported);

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

        if (current.hasValue(Group.OPEN)
         || current.hasValue(Scope.OPEN)
         || current.hasValue(List.OPEN))
        {
            // Arrow functions, grouped expressions, objects and arrays
            return true;
        }

        const next = tokenList.next;

        return classifier.isIdentifier(current) && next?.hasValue(Group.OPEN); // function call
    }

    #createIdentifier(token: Token): string
    {
        return `${EXPORTED_PREFIX}_${token.start}_${token.end}`;
    }
}
