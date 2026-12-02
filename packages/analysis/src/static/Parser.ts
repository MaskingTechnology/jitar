
import type { VariableKind, ESBindingPattern, ESInitializer, ObjectBindingProperty, RestArgument } from '../model';
import {
    ESBindingIdentifier, ESArrayBindingPattern, ESObjectBindingPattern, ESBindingProperty, ESBindingRest, ESBindingElement,
    ESBlock, ESExpression, ESVariable,
    ESFunction, ESArrowFunction, ESGeneratorFunction, ESParameter,
    ESClass, ESClassElement, ESField, ESMethod, ESGeneratorMethod, ESConstructor, ESGetter, ESSetter, ESStaticBlock,
    ESModule, ESImport, ESImportSpecifier, ESDynamicImport, ESExport, ESExportSpecifier, ESStatement
} from '../model';

import { Divider, isDivider } from './definitions/Divider';
import { Group } from './definitions/Group';
import { Keyword, isDeclaration, isRootKeyword, isContextualKeyword, isNotRootKeyword } from './definitions/Keyword';
import { List } from './definitions/List';
import { Operator } from './definitions/Operator';
import { Indicator } from './definitions/Indicator';
import { Scope } from './definitions/Scope';
import { TokenType } from './definitions/TokenType';

import ExpectedKeyword from './errors/ExpectedKeyword';
import ExpectedToken from './errors/ExpectedToken';
import UnexpectedKeyword from './errors/UnexpectedKeyword';
import UnexpectedParseResult from './errors/UnexpectedParseResult';
import UnexpectedToken from './errors/UnexpectedToken';

import Token from './models/Token';
import TokenList from './models/TokenList';

import Lexer from './Lexer';

const DEFAULT_IDENTIFIER = 'default';
const EXPORTED_PREFIX = '$_EXPORT';

export default class Parser
{
    readonly #lexer: Lexer;

    constructor(lexer = new Lexer())
    {
        this.#lexer = lexer;
    }

    parse(code: string): ESModule
    {
        const tokenList = this.#lexer.tokenize(code);
        const statements = this.#parseAll(tokenList);

        return new ESModule(statements);
    }

    parseStatement(code: string): ESStatement
    {
        const tokenList = this.#tokenize(code, 'a statement');
        const statement = this.#parseNext(tokenList);

        if (statement === undefined)
        {
            throw new UnexpectedParseResult('a statement');
        }

        return statement;
    }

    parseImport(code: string): ESImport
    {
        const tokenList = this.#tokenize(code, 'an import definition');
        const declaration = this.#parseKeyword(tokenList);

        if ((declaration instanceof ESImport) === false)
        {
            throw new UnexpectedParseResult('an import definition');
        }

        return declaration;
    }

    parseExport(code: string): ESExport
    {
        const tokenList = this.#tokenize(code, 'an export definition');
        const declaration = this.#parseKeyword(tokenList);

        if ((declaration instanceof ESExport) === false)
        {
            throw new UnexpectedParseResult('an export definition');
        }

        return declaration;
    }

    parseVariable(code: string): ESVariable
    {
        const tokenList = this.#tokenize(code, 'a variable definition');
        const declaration = this.#parseKeyword(tokenList);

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
        const declaration = this.#parseNext(tokenList);

        if ((declaration instanceof ESFunction) === false)
        {
            throw new UnexpectedParseResult('a function definition');
        }

        return declaration;
    }

    parseClass(code: string): ESClass
    {
        const tokenList = this.#tokenize(code, 'a class definition');
        const declaration = this.#parseKeyword(tokenList);

        if ((declaration instanceof ESClass) === false)
        {
            throw new UnexpectedParseResult('a class definition');
        }

        return declaration;
    }

    #parseAll(tokenList: TokenList): ESStatement[]
    {
        const statements: ESStatement[] = [];

        while (tokenList.notAtEnd())
        {
            const statement = this.#parseNext(tokenList);

            if (statement === undefined)
            {
                continue;
            }

            statements.push(statement);
        }

        return statements;
    }

    #parseNext(tokenList: TokenList, isAsync = false): ESStatement | undefined
    {
        const token = tokenList.current;

        if (this.#isValue(token))
        {
            return this.#parseExpression(tokenList);
        }
        else if (token.isType(TokenType.IDENTIFIER))
        {
            const next = tokenList.next;

            if (next?.hasValue(Operator.ARROW))
            {
                return this.#parseArrowFunction(tokenList, isAsync);
            }

            return this.#parseExpression(tokenList);
        }
        else if (token.isType(TokenType.KEYWORD))
        {
            if (isContextualKeyword(token.value))
            {
                const next = tokenList.next;
                const nextIsFunction = next !== undefined && (next.hasValue(Keyword.FUNCTION) || next.hasValue(Group.OPEN));

                if (token.hasValue(Keyword.ASYNC) && nextIsFunction)
                {
                    tokenList.step(); // Read away the async keyword

                    return this.#parseNext(tokenList, true);
                }
                else if (next === undefined || this.#atEndOfExpression(next))
                {
                    return this.#parseExpression(tokenList);
                }
            }

            if (token.hasValue(Keyword.RETURN))
            {
                return this.#parseExpression(tokenList);
            }

            if (isNotRootKeyword(token.value))
            {
                return this.#parseExpression(tokenList);
            }

            return this.#parseKeyword(tokenList, isAsync);
        }
        else if (token.isType(TokenType.REGEX))
        {
            return this.#parseExpression(tokenList);
        }
        else if (token.hasValue(Group.OPEN))
        {
            const next = this.#peekAfterCollection(tokenList, Group.OPEN, Group.CLOSE);

            if (next?.hasValue(Operator.ARROW))
            {
                return this.#parseArrowFunction(tokenList, isAsync);
            }

            return this.#parseExpression(tokenList);
        }
        else if (token.hasValue(Scope.OPEN))
        {
            // Object value
            return this.#parseExpression(tokenList);
        }
        else if (token.hasValue(List.OPEN))
        {
            // Array value
            return this.#parseExpression(tokenList);
        }
        else if (token.hasValue(Operator.NOT) || token.hasValue(Operator.SUBTRACT))
        {
            // Logical not or negative number
            return this.#parseExpression(tokenList);
        }
        else if (isDivider(token.value))
        {
            // Use cases:
            // - Terminator as end of statement
            // - Separator as multi declaration
            // - Scope as ternary else expression

            tokenList.step(); // Read away the divider

            return undefined;
        }

        throw new UnexpectedToken(token.value, token.start);
    }

    #isValue(token: Token): boolean
    {
        return token.isType(TokenType.LITERAL)
            || token.isType(TokenType.NUMBER)
            || token.isType(TokenType.BOOLEAN)
            || token.isType(TokenType.NOTHING)
            || token.hasValue(Keyword.NEW);
    }

    #parseKeyword(tokenList: TokenList, isAsync = false): ESStatement | undefined
    {
        const token = tokenList.current;

        tokenList.step(); // Read away the keyword

        switch (token.value)
        {
            case Keyword.IMPORT:

                if (tokenList.current.hasValue(Group.OPEN) && this.#hasLiteralSource(tokenList) === false)
                {
                    // Dynamic imports with a computed source (e.g. import(path)) are expressions

                    tokenList.stepBack(); // Step back to the import keyword

                    return this.#parseExpression(tokenList);
                }

                return this.#parseImport(tokenList);

            case Keyword.EXPORT:
                return this.#parseExport(tokenList);

            case Keyword.CLASS:
                return this.#parseClass(tokenList);

            case Keyword.FUNCTION:
                return this.#parseFunction(tokenList, isAsync);

            case Keyword.VAR:
                return this.#parseVariable(tokenList, 'var');

            case Keyword.LET:
                return this.#parseVariable(tokenList, 'let');

            case Keyword.CONST:
                return this.#parseVariable(tokenList, 'const');

            case Keyword.ASYNC:
                return this.#parseNext(tokenList, true);

            default:
                throw new UnexpectedKeyword(token.value, token.start);
        }
    }

    #parseImport(tokenList: TokenList): ESImport
    {
        const specifiers: ESImportSpecifier[] = [];

        let token = tokenList.current;

        if (token.isType(TokenType.LITERAL))
        {
            const from = this.#parseFrom(token.value);

            tokenList.step(); // Read away the source

            return new ESImport(specifiers, from);
        }
        else if (token.hasValue(Group.OPEN))
        {
            return this.#parseDynamicImport(tokenList);
        }

        if (token.hasValue(Scope.OPEN) === false && token.hasValue(Operator.MULTIPLY) === false)
        {
            // Default import (import name from 'module'), optionally followed by other imports

            specifiers.push(new ESImportSpecifier('default', DEFAULT_IDENTIFIER, token.value));

            token = tokenList.step(); // Read away the local name
        }

        if (token.hasValue(Divider.SEPARATOR))
        {
            token = tokenList.step(); // Read away the separator
        }

        if (token.hasValue(Operator.MULTIPLY))
        {
            // Namespace import, possibly after the default import (import name, * as all from 'module')

            const local = this.#parseNamespaceName(tokenList);

            specifiers.push(new ESImportSpecifier('namespace', undefined, local));

            token = tokenList.current;
        }

        if (token.hasValue(Scope.OPEN))
        {
            const named = this.#parseSpecifierList(tokenList, (imported, local) => new ESImportSpecifier('named', imported, local));

            specifiers.push(...named);

            token = tokenList.current;
        }

        if (token.hasValue(Keyword.FROM) === false)
        {
            throw new ExpectedKeyword(Keyword.FROM, token.start);
        }

        token = tokenList.step(); // Read away the FROM keyword

        const from = this.#parseFrom(token.value);

        tokenList.step(); // Read away the source

        return new ESImport(specifiers, from);
    }

    #parseExport(tokenList: TokenList): ESExport
    {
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

            token = tokenList.step(); // Read away the exported name
        }

        if (token.hasValue(Keyword.FROM) === false)
        {
            throw new ExpectedKeyword(Keyword.FROM, token.start);
        }

        token = tokenList.step(); // Read away the FROM keyword

        const from = this.#parseFrom(token.value);

        tokenList.step(); // Read away the source

        const specifier = new ESExportSpecifier('namespace', undefined, exported);

        return new ESExport([specifier], from);
    }

    #parseNamespaceName(tokenList: TokenList): string
    {
        let token = tokenList.step(); // Read away the * operator

        if (token.hasValue(Keyword.AS) === false)
        {
            throw new ExpectedKeyword(Keyword.AS, token.start);
        }

        token = tokenList.step(); // Read away the AS keyword

        const name = token.value;

        tokenList.step(); // Read away the name

        return name;
    }

    #parseSingleExport(tokenList: TokenList, isDefault: boolean): ESExport
    {
        let token = tokenList.current;
        let stepSize = 0;

        if (isDefault && this.#doesExportValue(tokenList))
        {
            // Default exports of values need to move to their own declaration

            const identifier = `${EXPORTED_PREFIX}_${token.start}_${token.end}`;

            tokenList.insert(
                new Token(TokenType.KEYWORD, Keyword.CONST, 0, 0),
                new Token(TokenType.IDENTIFIER, identifier, 0, 0),
                new Token(TokenType.OPERATOR, Operator.ASSIGN, 0, 0)
            );

            token = tokenList.current;
        }

        if (token.hasValue(Keyword.ASYNC))
        {
            token = tokenList.step(); // Read away the async keyword
            stepSize++;
        }

        let declarationKeyword: string | undefined = undefined;

        if (isDeclaration(token.value))
        {
            declarationKeyword = token.value;

            token = tokenList.step(); // Read away the declaration keyword
            stepSize++;

            if (token.hasValue(Indicator.GENERATOR))
            {
                token = tokenList.step(); // Read away the generator indicator
                stepSize++;
            }
        }

        const isFunctionOrClass = declarationKeyword === Keyword.FUNCTION || declarationKeyword === Keyword.CLASS;
        const isVariable = declarationKeyword !== undefined && isFunctionOrClass === false;

        if (isVariable)
        {
            // Variable declarations export the identifiers of all their declarators,
            // including multiple declarators (let a, b) and destructuring (const { a, b } = obj)

            const specifiers = this.#peekVariableIdentifiers(tokenList)
                .map(identifier => new ESExportSpecifier('named', identifier, isDefault ? DEFAULT_IDENTIFIER : identifier));

            tokenList.stepBack(stepSize); // Step back to the original position

            return new ESExport(specifiers, undefined);
        }

        if (isFunctionOrClass
         && (token.hasValue(Keyword.EXTENDS)
          || token.hasValue(Group.OPEN)
          || token.hasValue(Scope.OPEN)))
        {
            // Anonymous functions and class need an identifier

            const identifier = `${EXPORTED_PREFIX}_${token.start}_${token.end}`;

            tokenList.insert(new Token(TokenType.IDENTIFIER, identifier, 0, 0));

            token = tokenList.current;
        }

        const identifier = this.#isIdentifier(token) ? token.value : '';
        const exported = isDefault ? DEFAULT_IDENTIFIER : identifier;

        let from: string | undefined = undefined;

        token = tokenList.step(); // Read away the name

        if (token?.hasValue(Keyword.FROM))
        {
            token = tokenList.step(); // Read away the FROM keyword
            from = this.#parseFrom(token.value);
        }

        if (stepSize > 0)
        {
            stepSize++; // Include the name when stepping back

            tokenList.stepBack(stepSize); // Step back to the original position
        }

        const specifier = new ESExportSpecifier('named', identifier, exported);

        return new ESExport([specifier], from);
    }

    #peekVariableIdentifiers(tokenList: TokenList): string[]
    {
        // Reads the declarators without changing the token list (unlike #parseVariable),
        // so the declaration can be parsed normally after stepping back.

        const start = tokenList.position;
        const identifiers: string[] = [];

        while (tokenList.notAtEnd())
        {
            const binding = this.#parseBinding(tokenList);

            identifiers.push(...binding.identifiers);

            this.#parseInitializer(tokenList);

            if (tokenList.notAtEnd() && tokenList.current.hasValue(Divider.SEPARATOR))
            {
                tokenList.step(); // Read away the separator

                continue;
            }

            break;
        }

        tokenList.stepBack(tokenList.position - start);

        return identifiers;
    }

    #doesExportValue(tokenList: TokenList): boolean
    {
        const current = tokenList.current;

        if (this.#isValue(current))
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
        
        return this.#isIdentifier(current) && next?.hasValue(Group.OPEN); // function call
    }

    #parseMultiExport(tokenList: TokenList): ESExport
    {
        const specifiers = this.#parseSpecifierList(tokenList, (local, exported) => new ESExportSpecifier('named', local, exported));

        let from: string | undefined = undefined;
        let token = tokenList.current;

        if (token?.hasValue(Keyword.FROM))
        {
            token = tokenList.step(); // Read away the FROM keyword
            from = this.#parseFrom(token.value);
        }

        tokenList.step(); // Read away the source

        return new ESExport(specifiers, from);
    }

    #parseFrom(from: string): string
    {
        return from.slice(1, -1);
    }

    #parseSpecifierList<T>(tokenList: TokenList, createSpecifier: (name: string, alias: string) => T): T[]
    {
        // Parses { name, name as alias }. Without an alias, the name is used for both.

        const specifiers = [];

        let token = tokenList.step(); // Read away the scope open

        while (tokenList.notAtEnd())
        {
            if (token.hasValue(Scope.CLOSE))
            {
                tokenList.step(); // Read away the scope close

                break;
            }

            if (token.hasValue(Divider.SEPARATOR))
            {
                token = tokenList.step(); // Read away the separator

                continue;
            }

            const name = token.value;
            let alias = name;

            if (tokenList.next.hasValue(Keyword.AS))
            {
                token = tokenList.step(2); // Read away the name and the AS keyword
                alias = token.value;
            }

            specifiers.push(createSpecifier(name, alias));

            token = tokenList.step();
        }

        return specifiers;
    }

    #parseVariable(tokenList: TokenList, kind: VariableKind): ESVariable
    {
        const binding = this.#parseBinding(tokenList);
        const initializer = this.#parseInitializer(tokenList);

        if (tokenList.notAtEnd() && tokenList.current.hasValue(Divider.SEPARATOR))
        {
            // Every declarator becomes its own declaration of the same kind (let a, b => let a; let b)
            tokenList.step(); // Read away the comma
            tokenList.insert(new Token(TokenType.KEYWORD, kind, 0, 0));
        }

        return new ESVariable(kind, binding, initializer);
    }

    #parseBinding(tokenList: TokenList): ESBindingPattern
    {
        const token = tokenList.current;

        if (token.hasValue(Operator.SPREAD))
        {
            return this.#parseBindingRest(tokenList);
        }

        return this.#parseBindingTarget(tokenList);
    }

    #parseBindingTarget(tokenList: TokenList): RestArgument
    {
        const token = tokenList.current;

        if (token.hasValue(List.OPEN))
        {
            return this.#parseArrayBindingPattern(tokenList);
        }
        else if (token.hasValue(Scope.OPEN))
        {
            return this.#parseObjectBindingPattern(tokenList);
        }

        return this.#parseBindingIdentifier(tokenList);
    }

    #parseBindingRest(tokenList: TokenList): ESBindingRest
    {
        tokenList.step(); // Read away the spread operator

        const argument = this.#parseBindingTarget(tokenList);

        return new ESBindingRest(argument);
    }

    #parseArrayBindingPattern(tokenList: TokenList): ESArrayBindingPattern
    {
        const elements = this.#parseBindingElements(tokenList, List.CLOSE);

        return new ESArrayBindingPattern(elements);
    }

    #parseObjectBindingPattern(tokenList: TokenList): ESObjectBindingPattern
    {
        const properties = this.#parseBindingList(tokenList, Scope.CLOSE, () => this.#parseObjectBindingProperty(tokenList));

        return new ESObjectBindingPattern(properties);
    }

    #parseObjectBindingProperty(tokenList: TokenList): ObjectBindingProperty
    {
        let token = tokenList.current;

        if (token.hasValue(Operator.SPREAD))
        {
            return this.#parseBindingRest(tokenList);
        }

        const key = token.value;

        token = tokenList.step(); // Read away the key

        if (token.hasValue(Divider.SCOPE) === false)
        {
            // Shorthand property (e.g. { name } or { name = 'value' })

            const binding = new ESBindingIdentifier(key);
            const initializer = this.#parseInitializer(tokenList);

            return new ESBindingProperty(key, new ESBindingElement(binding, initializer));
        }

        token = tokenList.step(); // Read away the colon

        if (token.hasValue(Scope.OPEN) === false && token.hasValue(List.OPEN) === false && this.#isIdentifier(token) === false)
        {
            throw new ExpectedToken('an identifier', token.start);
        }

        // Renamed (e.g. { name: label }) or nested (e.g. { address: { city } }) property
        const binding = this.#parseBindingTarget(tokenList);
        const initializer = this.#parseInitializer(tokenList);

        return new ESBindingProperty(key, new ESBindingElement(binding, initializer));
    }

    #parseBindingElements(tokenList: TokenList, closeId: string): ESBindingElement[]
    {
        return this.#parseBindingList(tokenList, closeId, () =>
        {
            const binding = this.#parseBinding(tokenList);
            const initializer = this.#parseInitializer(tokenList);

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
            else if (token.hasValue(Divider.SEPARATOR))
            {
                // End of an item

                tokenList.step(); // Read away the separator

                continue;
            }

            items.push(parseItem());
        }

        return items;
    }

    #parseParameters(tokenList: TokenList): ESParameter[]
    {
        // Parameters are binding elements in a group: (a, b = 1, { c }, ...d)

        return this.#parseBindingElements(tokenList, Group.CLOSE)
            .map(element => new ESParameter(element.binding, element.initializer));
    }

    #parseBindingIdentifier(tokenList: TokenList): ESBindingIdentifier
    {
        const token = tokenList.current;

        tokenList.step(); // Read away the identifier

        return new ESBindingIdentifier(token.value);
    }

    #parseInitializer(tokenList: TokenList): ESInitializer | undefined
    {
        let token = tokenList.current;

        if (token.hasValue(Operator.ASSIGN) === false)
        {
            if (token.hasValue(Divider.TERMINATOR))
            {
                tokenList.step(); // Read away the terminator
            }

            return undefined;
        }

        token = tokenList.step(); // Read away the assignment operator

        if (token.hasValue(Keyword.IMPORT))
        {
            // A dynamic import as a value is an expression, only import statements are module dependencies
            return this.#parseExpression(tokenList);
        }

        const value = this.#parseNext(tokenList, false);

        if (value === undefined
         || value instanceof ESExpression
         || value instanceof ESFunction
         || value instanceof ESClass)
        {
            return value;
        }

        throw new UnexpectedParseResult('an initializer');
    }

    #parseFunction(tokenList: TokenList, isAsync: boolean): ESFunction
    {
        let token = tokenList.current;
        let identifier: string | undefined = undefined;
        let isGenerator = false;

        if (token.hasValue(Indicator.GENERATOR))
        {
            isGenerator = true;

            token = tokenList.step(); // Read away the generator operator
        }

        if (this.#isIdentifier(token))
        {
            identifier = token.value;

            tokenList.step(); // Read away the function identifier
        }

        const parameters = this.#parseParameters(tokenList);

        token = tokenList.current;

        if (token.hasValue(Scope.OPEN) === false)
        {
            throw new ExpectedToken(Scope.OPEN, token.start);
        }

        const body = this.#parseBlock(tokenList);

        if (isGenerator)
        {
            return new ESGeneratorFunction(identifier, parameters, body, isAsync);
        }
        
        return new ESFunction(identifier, parameters, body, isAsync);
    }

    #parseArrowFunction(tokenList: TokenList, isAsync: boolean): ESArrowFunction
    {
        let token = tokenList.current;
        let parameters: ESParameter[];

        if (token.hasValue(Group.OPEN))
        {
            parameters = this.#parseParameters(tokenList);
        }
        else
        {
            const binding = this.#parseBindingIdentifier(tokenList);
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
            body = this.#parseBlock(tokenList);
        }
        else
        {
            const expression = this.#parseExpression(tokenList);

            body = new ESBlock(expression.code);
        }

        return new ESArrowFunction(parameters, body, isAsync);
    }

    #parseClass(tokenList: TokenList): ESClass
    {
        this.#expectNotAtEnd(tokenList, Scope.OPEN);

        let token = tokenList.current;

        let identifier: string | undefined = undefined;
        let superClass: string | undefined = undefined;

        if (this.#isIdentifier(token))
        {
            identifier = token.value;

            token = tokenList.step(); // Read away the class identifier

            this.#expectNotAtEnd(tokenList, Scope.OPEN);
        }

        if (token.hasValue(Keyword.EXTENDS))
        {
            token = tokenList.step(); // Read away the extends keyword

            this.#expectNotAtEnd(tokenList, 'a superclass');

            superClass = token.value;

            token = tokenList.step(); // Read away the extends name

            this.#expectNotAtEnd(tokenList, Scope.OPEN);
        }

        if (token.hasValue(Scope.OPEN) === false)
        {
            throw new ExpectedToken(Scope.OPEN, token.start);
        }

        const elements = this.#parseClassElements(tokenList);

        return new ESClass(identifier, superClass, elements);
    }

    #parseClassElements(tokenList: TokenList): ESClassElement[]
    {
        let token = tokenList.step(); // Read away the scope open

        const elements = [];

        while (true)
        {
            this.#expectNotAtEnd(tokenList, Scope.CLOSE); // The code ended before the class was closed

            if (token.hasValue(Scope.CLOSE))
            {
                tokenList.step(); // Read away the scope close

                break;
            }

            if (token.hasValue(Divider.TERMINATOR))
            {
                // Terminators are valid class elements without meaning (e.g. after a function valued field)

                token = tokenList.step(); // Read away the terminator

                continue;
            }

            const element = this.#parseClassElement(tokenList);

            elements.push(element);

            token = tokenList.current;
        }

        return elements;
    }

    #parseClassElement(tokenList: TokenList): ESClassElement
    {
        let token = tokenList.current;

        let isStatic = false;
        let isPrivate = false;
        let isAsync = false;

        while (tokenList.notAtEnd())
        {
            if (token.hasValue(Indicator.PRIVATE))
            {
                isPrivate = true;
            }
            else if (this.#isClassModifier(token) && this.#isClassElementName(tokenList))
            {
                // Modifier keywords can also be used as element names (e.g. get(key), set(key, value))
                break;
            }
            else if (token.hasValue(Keyword.STATIC) && tokenList.next?.hasValue(Scope.OPEN))
            {
                return this.#parseStaticBlock(tokenList);
            }
            else if (token.hasValue(Keyword.STATIC))
            {
                isStatic = true;
            }
            else if (token.hasValue(Keyword.ASYNC))
            {
                isAsync = true;
            }
            else if (token.hasValue(Keyword.CONSTRUCTOR))
            {
                return this.#parseConstructor(tokenList);
            }
            else if (token.hasValue(Keyword.GET))
            {
                return this.#parseGetter(tokenList, isStatic);
            }
            else if (token.hasValue(Keyword.SET))
            {
                return this.#parseSetter(tokenList, isStatic);
            }
            else if (token.hasValue(Indicator.GENERATOR))
            {
                token = tokenList.step(); // Read away the generator indicator

                if (token.hasValue(Indicator.PRIVATE))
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

        return nextToken.hasValue(Group.OPEN)
            ? this.#parseMethod(tokenList, isStatic, isPrivate, isAsync, false)
            : this.#parseField(tokenList, isStatic, isPrivate);
    }

    #isClassModifier(token: Token): boolean
    {
        return token.hasValue(Keyword.STATIC)
            || token.hasValue(Keyword.ASYNC)
            || token.hasValue(Keyword.GET)
            || token.hasValue(Keyword.SET);
    }

    #isClassElementName(tokenList: TokenList): boolean
    {
        const next = tokenList.next;

        return next === undefined
            || next.hasValue(Group.OPEN)
            || next.hasValue(Operator.ASSIGN)
            || next.hasValue(Divider.TERMINATOR)
            || next.hasValue(Scope.CLOSE);
    }

    #parseStaticBlock(tokenList: TokenList): ESStaticBlock
    {
        tokenList.step(); // Read away the static keyword

        const body = this.#parseBlock(tokenList);

        return new ESStaticBlock(body);
    }

    #parseConstructor(tokenList: TokenList): ESConstructor
    {
        tokenList.step(); // Read away the constructor keyword
        
        const parameters = this.#parseParameters(tokenList);

        const token = tokenList.current;

        if (token.hasValue(Scope.OPEN) === false)
        {
            throw new ExpectedToken(Scope.OPEN, token.start);
        }

        const body = this.#parseBlock(tokenList);

        return new ESConstructor(parameters, body);
    }

    #parseGetter(tokenList: TokenList, isStatic: boolean): ESGetter
    {
        let isPrivate = false;

        let token = tokenList.step(); // Read away the get keyword

        if (token.hasValue(Indicator.PRIVATE))
        {
            isPrivate = true;

            token = tokenList.step(); // Read away the private indicator
        }

        const identifier = token.value;

        tokenList.step(); // Read away the identifier

        const parameters = this.#parseParameters(tokenList);

        if (parameters.length !== 0)
        {
            throw new UnexpectedParseResult('an empty parameter list');
        }

        token = tokenList.current;

        if (token.hasValue(Scope.OPEN) === false)
        {
            throw new ExpectedToken(Scope.OPEN, token.start);
        }

        const body = this.#parseBlock(tokenList);

        return new ESGetter(identifier, isStatic, isPrivate, body);
    }

    #parseSetter(tokenList: TokenList, isStatic: boolean): ESSetter
    {
        let isPrivate = false;

        let token = tokenList.step(); // Read away the set keyword

        if (token.hasValue(Indicator.PRIVATE))
        {
            isPrivate = true;

            token = tokenList.step(); // Read away the private indicator
        }

        const identifier = token.value;

        tokenList.step(); // Read away the identifier
        
        const parameters = this.#parseParameters(tokenList);

        token = tokenList.current;

        if (parameters.length !== 1)
        {
            throw new UnexpectedParseResult('exactly one setter parameter');
        }

        if (token.hasValue(Scope.OPEN) === false)
        {
            throw new ExpectedToken(Scope.OPEN, token.start);
        }

        const body = this.#parseBlock(tokenList);

        return new ESSetter(identifier, isStatic, isPrivate, parameters[0], body);
    }

    #parseMethod(tokenList: TokenList, isStatic: boolean, isPrivate: boolean, isAsync: boolean, isGenerator: boolean): ESMethod
    {
        let token = tokenList.current;
        
        const identifier = token.value;

        tokenList.step(); // Read away the identifier

        const parameters = this.#parseParameters(tokenList);

        token = tokenList.current;

        if (token.hasValue(Scope.OPEN) === false)
        {
            throw new ExpectedToken(Scope.OPEN, token.start);
        }

        const body = this.#parseBlock(tokenList);

        if (isGenerator)
        {
            return new ESGeneratorMethod(identifier, isStatic, isPrivate, parameters, body, isAsync);
        }

        return new ESMethod(identifier, isStatic, isPrivate, parameters, body, isAsync);
    }

    #parseField(tokenList: TokenList, isStatic: boolean, isPrivate: boolean): ESField
    {
        const token = tokenList.current;

        const identifier = token.value;

        tokenList.step(); // Read away the name

        const initializer = this.#parseInitializer(tokenList);

        return new ESField(identifier, isStatic, isPrivate, initializer);
    }

    #parseBlock(tokenList: TokenList): ESBlock
    {
        const first = tokenList.current;
        const last = this.#skipCollection(tokenList, Scope.OPEN, Scope.CLOSE);

        // Opaque code is taken from the source as is, so it keeps its exact meaning, formatting and comments
        const code = tokenList.slice(first, last);

        return new ESBlock(code);
    }

    #parseExpression(tokenList: TokenList): ESExpression
    {
        const first = tokenList.current;

        let last = first;
        let token = first;

        while (tokenList.notAtEnd())
        {
            const collection = this.#getCollection(token);

            if (collection !== undefined)
            {
                last = this.#skipCollection(tokenList, collection.openId, collection.closeId);
            }
            else
            {
                last = token;

                tokenList.step();
            }

            token = tokenList.current;

            if (token === undefined)
            {
                break;
            }

            if (this.#atEndOfExpression(token))
            {
                if (token.hasValue(Divider.TERMINATOR))
                {
                    tokenList.step(); // Read away the terminator
                }

                break;
            }
        }

        const code = tokenList.slice(first, last);

        return new ESExpression(code);
    }

    #getCollection(token: Token): { openId: string, closeId: string } | undefined
    {
        if (token.hasValue(List.OPEN))
        {
            return { openId: List.OPEN, closeId: List.CLOSE };
        }
        else if (token.hasValue(Group.OPEN))
        {
            return { openId: Group.OPEN, closeId: Group.CLOSE };
        }
        else if (token.hasValue(Scope.OPEN))
        {
            return { openId: Scope.OPEN, closeId: Scope.CLOSE };
        }

        return undefined;
    }

    #skipCollection(tokenList: TokenList, openId: string, closeId: string): Token
    {
        // Reads away the collection including its nested collections of the same kind,
        // and returns its last token (the close, or the last token when the code ends early).

        let last = tokenList.current;
        let depth = 0;

        while (tokenList.notAtEnd())
        {
            const token = tokenList.current;

            last = token;

            tokenList.step();

            if (token.hasValue(openId))
            {
                depth++;
            }
            else if (token.hasValue(closeId))
            {
                depth--;

                if (depth === 0)
                {
                    break;
                }
            }
        }

        return last;
    }

    #peekAfterCollection(tokenList: TokenList, openId: string, closeId: string): Token | undefined
    {
        const start = tokenList.position;

        this.#skipCollection(tokenList, openId, closeId);

        const token = tokenList.current;
        const end = tokenList.position;

        tokenList.stepBack(end - start);

        return token;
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

    #parseDynamicImport(tokenList: TokenList): ESDynamicImport
    {
        const token = tokenList.step(); // Read away the open group

        const from = this.#parseFrom(token.value);

        const next = tokenList.step(2); // Read away the source and the close group

        if (this.#continuesStatement(next) === false)
        {
            return new ESDynamicImport(from);
        }

        // The result of the import is used (e.g. import('x').then(...))
        const chain = this.#parseExpression(tokenList);

        return new ESDynamicImport(from, chain);
    }

    #hasLiteralSource(tokenList: TokenList): boolean
    {
        // Checks for a single literal between the group open and close: ('module')
        // Template literals with substitutions are computed, so they don't count.

        const source = tokenList.next;
        const close = tokenList.get(tokenList.position + 2);

        return source !== undefined
            && source.isType(TokenType.LITERAL)
            && source.value.includes('${') === false
            && close !== undefined
            && close.hasValue(Group.CLOSE);
    }

    #continuesStatement(next: Token | undefined): boolean
    {
        if (next === undefined
         || next.hasValue(Divider.TERMINATOR)
         || next.hasValue(Scope.CLOSE))
        {
            return false;
        }

        if (next.followsNewline)
        {
            // A new line only continues the statement with an operator (e.g. .then), call or index
            return next.isType(TokenType.OPERATOR)
                || next.hasValue(Group.OPEN)
                || next.hasValue(List.OPEN);
        }

        return true;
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

    #atEndOfExpression(token: Token): boolean
    {
        return [Divider.TERMINATOR, Divider.SEPARATOR].includes(token.value)
            || [List.CLOSE, Group.CLOSE, Scope.CLOSE].includes(token.value)
            || isRootKeyword(token.value);
    }

    #isIdentifier(token: Token): boolean
    {
        return token.isType(TokenType.IDENTIFIER)
            || (token.isType(TokenType.KEYWORD) && isContextualKeyword(token.value));
    }
}
