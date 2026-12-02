
import type { ESStatement } from '../model';
import { ESModule, ESImport, ESExport, ESVariable, ESFunction, ESClass } from '../model';

import UnexpectedParseResult from './errors/UnexpectedParseResult';

import type TokenList from './models/TokenList';

import ParserContext from './parsers/ParserContext';

import Lexer from './Lexer';

export default class Parser
{
    // The parsing itself is split per grammar area (statements, variables, bindings, functions,
    // classes, imports, exports and opaque code); see the parsers folder.

    readonly #lexer: Lexer;
    readonly #context: ParserContext;

    constructor(lexer = new Lexer())
    {
        this.#lexer = lexer;
        this.#context = new ParserContext();
    }

    parse(code: string): ESModule
    {
        const tokenList = this.#lexer.tokenize(code);
        const statements = this.#context.statements.parseAll(tokenList);

        return new ESModule(statements);
    }

    parseStatement(code: string): ESStatement
    {
        const tokenList = this.#tokenize(code, 'a statement');
        const statement = this.#context.statements.parseNext(tokenList);

        if (statement === undefined)
        {
            throw new UnexpectedParseResult('a statement');
        }

        return statement;
    }

    parseImport(code: string): ESImport
    {
        const tokenList = this.#tokenize(code, 'an import definition');
        const declaration = this.#context.statements.parseKeyword(tokenList);

        if ((declaration instanceof ESImport) === false)
        {
            throw new UnexpectedParseResult('an import definition');
        }

        return declaration;
    }

    parseExport(code: string): ESExport
    {
        const tokenList = this.#tokenize(code, 'an export definition');
        const declaration = this.#context.statements.parseKeyword(tokenList);

        if ((declaration instanceof ESExport) === false)
        {
            throw new UnexpectedParseResult('an export definition');
        }

        return declaration;
    }

    parseVariable(code: string): ESVariable
    {
        const tokenList = this.#tokenize(code, 'a variable definition');
        const declaration = this.#context.statements.parseKeyword(tokenList);

        if ((declaration instanceof ESVariable) === false)
        {
            throw new UnexpectedParseResult('a variable definition');
        }

        return declaration;
    }

    parseFunction(code: string): ESFunction
    {
        const tokenList = this.#tokenize(code, 'a function definition');

        // Parsed as a statement, because arrow functions don't start with a keyword
        const declaration = this.#context.statements.parseNext(tokenList);

        if ((declaration instanceof ESFunction) === false)
        {
            throw new UnexpectedParseResult('a function definition');
        }

        return declaration;
    }

    parseClass(code: string): ESClass
    {
        const tokenList = this.#tokenize(code, 'a class definition');
        const declaration = this.#context.statements.parseKeyword(tokenList);

        if ((declaration instanceof ESClass) === false)
        {
            throw new UnexpectedParseResult('a class definition');
        }

        return declaration;
    }

    #tokenize(code: string, expected: string): TokenList
    {
        const tokenList = this.#lexer.tokenize(code);

        if (tokenList.size === 0)
        {
            throw new UnexpectedParseResult(expected);
        }

        return tokenList;
    }
}
