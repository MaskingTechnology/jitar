
import type { ClassVisibility, ClassLocation, VariableType } from '../model';
import {
    ESBinding, ESIdentifierBinding, ESArrayBinding, ESObjectBinding, ESPropertyBinding, ESBindingElement,
    ESBlock, ESExpression, ESVariable,
    ESFunction, ESArrowFunction, ESGeneratorFunction, ESParameter,
    ESClass, ESClassMember, ESField, ESMethod, ESGeneratorMethod, ESConstructor, ESGetter, ESSetter, ESStaticBlock,
    ESModule, ESModuleMember, ESExport, ESImport, ESDynamicImport, ESStatement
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
import Coder from './Coder';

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
        const members: ESModuleMember[] = [];

        let token = tokenList.current;

        if (token.isType(TokenType.LITERAL))
        {
            const from = this.#parseFrom(token.value);

            tokenList.step(); // Read away the source

            return new ESImport(members, from);
        }
        else if (token.hasValue(Group.OPEN))
        {
            return this.#parseDynamicImport(tokenList);
        }

        if (token.hasValue(Scope.OPEN) === false)
        {
            // Keep the * indicator, otherwise use the default identifier
            const identifier = token.hasValue(Operator.MULTIPLY) ? Operator.MULTIPLY : DEFAULT_IDENTIFIER;

            let alias = token.value;

            token = tokenList.step(); // Read away the identifier

            if (token.hasValue(Keyword.AS))
            {
                token = tokenList.step(); // Read away the AS keyword
                alias = token.value;

                token = tokenList.step(); // Read away the alias identifier
            }

            members.push(new ESModuleMember(identifier, alias));
        }

        if (token.hasValue(Divider.SEPARATOR))
        {
            token = tokenList.step(); // Read away the separator
        }

        if (token.hasValue(Operator.MULTIPLY))
        {
            // Namespace import after the default member (import name, * as all from 'module')

            const member = this.#parseNamespaceMember(tokenList);

            members.push(member);

            token = tokenList.current;
        }

        if (token.hasValue(Scope.OPEN))
        {
            const parsedMembers = this.#parseModuleMembers(tokenList);

            members.push(...parsedMembers);

            token = tokenList.current;
        }

        if (token.hasValue(Keyword.FROM) === false)
        {
            throw new ExpectedKeyword(Keyword.FROM, token.start);
        }

        token = tokenList.step(); // Read away the FROM keyword

        const from = this.#parseFrom(token.value);

        tokenList.step(); // Read away the source

        return new ESImport(members, from);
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
        let alias: string | undefined = undefined;

        if (token.hasValue(Keyword.AS))
        {
            token = tokenList.step(); // Read away the AS keyword
            alias = token.value;

            token = tokenList.step(); // Read away the alias
        }

        if (token.hasValue(Keyword.FROM) === false)
        {
            throw new ExpectedKeyword(Keyword.FROM, token.start);
        }

        token = tokenList.step(); // Read away the FROM keyword

        const from = this.#parseFrom(token.value);

        tokenList.step(); // Read away the source

        const member = new ESModuleMember(Operator.MULTIPLY, alias);

        return new ESExport([member], from);
    }

    #parseNamespaceMember(tokenList: TokenList): ESModuleMember
    {
        let token = tokenList.step(); // Read away the * operator

        if (token.hasValue(Keyword.AS) === false)
        {
            throw new ExpectedKeyword(Keyword.AS, token.start);
        }

        token = tokenList.step(); // Read away the AS keyword

        const alias = token.value;

        tokenList.step(); // Read away the alias

        return new ESModuleMember(Operator.MULTIPLY, alias);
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

            const alias = isDefault ? DEFAULT_IDENTIFIER : undefined;
            const members = this.#peekVariableIdentifiers(tokenList)
                .map(identifier => new ESModuleMember(identifier, alias));

            tokenList.stepBack(stepSize); // Step back to the original position

            return new ESExport(members, undefined);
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
        const alias = isDefault ? DEFAULT_IDENTIFIER : undefined;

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

        const member = new ESModuleMember(identifier, alias);

        return new ESExport([member], from);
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
        const members = this.#parseModuleMembers(tokenList);

        let from: string | undefined = undefined;
        let token = tokenList.current;

        if (token?.hasValue(Keyword.FROM))
        {
            token = tokenList.step(); // Read away the FROM keyword
            from = this.#parseFrom(token.value);
        }

        tokenList.step(); // Read away the source

        return new ESExport(members, from);
    }

    #parseFrom(from: string): string
    {
        return from.slice(1, -1);
    }

    #parseModuleMembers(tokenList: TokenList): ESModuleMember[]
    {
        const members = [];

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

            const member = this.#parseModuleMember(tokenList);

            members.push(member);

            token = tokenList.step();
        }

        return members;
    }

    #parseModuleMember(tokenList: TokenList): ESModuleMember
    {
        let token = tokenList.current;

        const identifier = token.value;
        let alias: string | undefined = undefined;

        if (tokenList.next.hasValue(Keyword.AS))
        {
            token = tokenList.step(2); // Read away the AS keyword
            alias = token.value;
        }

        return new ESModuleMember(identifier, alias);
    }

    #parseVariable(tokenList: TokenList, type: VariableType): ESVariable
    {
        const binding = this.#parseBinding(tokenList);
        const initializer = this.#parseInitializer(tokenList);

        if (tokenList.notAtEnd() && tokenList.current.hasValue(Divider.SEPARATOR))
        {
            tokenList.step(); // Read away the comma
            tokenList.insert(new Token(TokenType.KEYWORD, type, 0, 0));
        }

        return new ESVariable(type, binding, initializer);
    }

    #parseBinding(tokenList: TokenList): ESBinding
    {
        const token = tokenList.current;

        if (token.hasValue(List.OPEN))
        {
            return this.#parseArrayBinding(tokenList);
        }
        else if (token.hasValue(Scope.OPEN))
        {
            return this.#parseObjectBinding(tokenList);
        }

        return this.#parseIdentifierBinding(tokenList);
    }

    #parseArrayBinding(tokenList: TokenList): ESArrayBinding
    {
        const elements = this.#parseBindingElements(tokenList, List.CLOSE);

        return new ESArrayBinding(elements);
    }

    #parseObjectBinding(tokenList: TokenList): ESObjectBinding
    {
        const elements = this.#parseBindingElements(tokenList, Scope.CLOSE);

        return new ESObjectBinding(elements);
    }

    #parseBindingElements(tokenList: TokenList, closeId: string): ESBindingElement[]
    {
        const elements = [];

        tokenList.step(); // Read away the group open

        while (tokenList.notAtEnd())
        {
            const token = tokenList.current;

            if (token.hasValue(closeId))
            {
                // End of the element list

                tokenList.step(); // Read away the group close

                break;
            }
            else if (token.hasValue(Divider.SEPARATOR))
            {
                // End of element

                tokenList.step(); // Read away the separator

                continue;
            }

            const binding = this.#parseBinding(tokenList);
            const initializer = this.#parseInitializer(tokenList);

            const element = new ESBindingElement(binding, initializer);
            elements.push(element);
        }

        return elements;
    }

    #parseParameters(tokenList: TokenList): ESParameter[]
    {
        // Parameters are binding elements in a group: (a, b = 1, { c }, ...d)

        return this.#parseBindingElements(tokenList, Group.CLOSE)
            .map(element => new ESParameter(element.binding, element.initializer));
    }

    #parseIdentifierBinding(tokenList: TokenList): ESBinding
    {
        let token = tokenList.current;
        let isRest = false;

        if (token.hasValue(Operator.SPREAD))
        {
            isRest = true;
            token = tokenList.step();
        }

        const property = token.value;

        tokenList.step(); // Read away the identifier

        const nextToken = tokenList.current;

        if (nextToken.hasValue(Divider.SCOPE))
        {
            return this.#parsePropertyBinding(tokenList, property);
        }

        return new ESIdentifierBinding(property, isRest);
    }

    #parsePropertyBinding(tokenList: TokenList, property: string): ESPropertyBinding
    {
        tokenList.step(); // Read away the colon

        const identifierToken = tokenList.current;

        // Check if the value is a nested destructuring (object or array)
        if (identifierToken.hasValue(Scope.OPEN) || identifierToken.hasValue(List.OPEN))
        {
            const nestedBinding = this.#parseBinding(tokenList);

            return new ESPropertyBinding(property, nestedBinding.toString(), nestedBinding);
        }

        if (this.#isIdentifier(identifierToken) === false)
        {
            throw new ExpectedToken('an identifier', identifierToken.start);
        }

        const identifier = identifierToken.value;

        tokenList.step(); // Read away the identifier

        return new ESPropertyBinding(property, identifier);
    }

    #parseInitializer(tokenList: TokenList): ESStatement | undefined
    {
        const token = tokenList.current;

        if (token.hasValue(Operator.ASSIGN) === false)
        {
            if (token.hasValue(Divider.TERMINATOR))
            {
                tokenList.step(); // Read away the terminator
            }

            return undefined;
        }

        tokenList.step(); // Read away the assignment operator

        return this.#parseNext(tokenList, false);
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
            const binding = this.#parseIdentifierBinding(tokenList);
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
        let parent: string | undefined = undefined;

        if (this.#isIdentifier(token))
        {
            identifier = token.value;

            token = tokenList.step(); // Read away the class identifier

            this.#expectNotAtEnd(tokenList, Scope.OPEN);
        }

        if (token.hasValue(Keyword.EXTENDS))
        {
            token = tokenList.step(); // Read away the extends keyword

            this.#expectNotAtEnd(tokenList, 'a parent class');

            parent = token.value;

            token = tokenList.step(); // Read away the extends name

            this.#expectNotAtEnd(tokenList, Scope.OPEN);
        }

        if (token.hasValue(Scope.OPEN) === false)
        {
            throw new ExpectedToken(Scope.OPEN, token.start);
        }

        const members = this.#parseClassMembers(tokenList);

        return new ESClass(identifier, parent, members);
    }

    #parseClassMembers(tokenList: TokenList): ESClassMember[]
    {
        let token = tokenList.step(); // Read away the scope open

        const members = [];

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

            const member = this.#parseClassMember(tokenList);

            members.push(member);

            token = tokenList.current;
        }

        return members;
    }

    #parseClassMember(tokenList: TokenList): ESClassMember
    {
        let token = tokenList.current;

        let visibility: ClassVisibility = 'public';
        let location: ClassLocation = 'instance';
        let isAsync = false;

        while (tokenList.notAtEnd())
        {
            if (token.hasValue(Indicator.PRIVATE))
            {
                visibility = 'private';
            }
            else if (this.#isClassModifier(token) && this.#isClassMemberName(tokenList))
            {
                // Modifier keywords can also be used as member names (e.g. get(key), set(key, value))
                break;
            }
            else if (token.hasValue(Keyword.STATIC) && tokenList.next?.hasValue(Scope.OPEN))
            {
                return this.#parseStaticBlock(tokenList);
            }
            else if (token.hasValue(Keyword.STATIC))
            {
                location = 'static';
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
                return this.#parseGetter(tokenList, location);
            }
            else if (token.hasValue(Keyword.SET))
            {
                return this.#parseSetter(tokenList, location);
            }
            else if (token.hasValue(Indicator.GENERATOR))
            {
                token = tokenList.step(); // Read away the generator indicator

                if (token.hasValue(Indicator.PRIVATE))
                {
                    visibility = 'private';

                    tokenList.step(); // Read away the private indicator
                }

                return this.#parseMethod(tokenList, visibility, location, isAsync, true);
            }
            else
            {
                break;
            }

            token = tokenList.step();
        }

        const nextToken = tokenList.next;

        return nextToken.hasValue(Group.OPEN)
            ? this.#parseMethod(tokenList, visibility, location, isAsync, false)
            : this.#parseField(tokenList, visibility, location);
    }

    #isClassModifier(token: Token): boolean
    {
        return token.hasValue(Keyword.STATIC)
            || token.hasValue(Keyword.ASYNC)
            || token.hasValue(Keyword.GET)
            || token.hasValue(Keyword.SET);
    }

    #isClassMemberName(tokenList: TokenList): boolean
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

    #parseGetter(tokenList: TokenList, location: ClassLocation): ESGetter
    {
        let visibility: ClassVisibility = 'public';

        let token = tokenList.step(); // Read away the get keyword
        
        if (token.hasValue(Indicator.PRIVATE))
        {
            visibility = 'private';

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

        return new ESGetter(identifier, visibility, location, body);
    }

    #parseSetter(tokenList: TokenList, location: ClassLocation): ESSetter
    {
        let visibility: ClassVisibility = 'public';

        let token = tokenList.step(); // Read away the set keyword
        
        if (token.hasValue(Indicator.PRIVATE))
        {
            visibility = 'private';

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

        return new ESSetter(identifier, visibility, location, parameters[0], body);
    }

    #parseMethod(tokenList: TokenList, visibility: ClassVisibility, location: ClassLocation, isAsync: boolean, isGenerator: boolean): ESMethod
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
            return new ESGeneratorMethod(identifier, visibility, location, parameters, body, isAsync);
        }

        return new ESMethod(identifier, visibility, location, parameters, body, isAsync);
    }

    #parseField(tokenList: TokenList, visibility: ClassVisibility, location: ClassLocation): ESField
    {
        const token = tokenList.current;

        const identifier = token.value;

        tokenList.step(); // Read away the name

        const initializer = this.#parseInitializer(tokenList);

        return new ESField(identifier, visibility, location, initializer);
    }

    #parseBlock(tokenList: TokenList): ESBlock
    {
        const coder = this.#parseCollectionToCode(tokenList, Scope.OPEN, Scope.CLOSE);
        
        const code = coder.generate();

        return new ESBlock(code);
    }

    #parseExpression(tokenList: TokenList): ESExpression
    {
        const coder = new Coder();

        let token = tokenList.current;

        while (tokenList.notAtEnd())
        {
            if (token.hasValue(List.OPEN))
            {
                const array = this.#parseCollectionToCode(tokenList, List.OPEN, List.CLOSE);

                coder.merge(array);

                token = tokenList.current;
            }
            else if (token.hasValue(Group.OPEN))
            {
                const group = this.#parseCollectionToCode(tokenList, Group.OPEN, Group.CLOSE);

                coder.merge(group);

                token = tokenList.current;
            }
            else if (token.hasValue(Scope.OPEN))
            {
                const scope = this.#parseCollectionToCode(tokenList, Scope.OPEN, Scope.CLOSE);

                coder.merge(scope);

                token = tokenList.current;
            }
            else
            {
                coder.append(token);

                token = tokenList.step();
            }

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

        const code = coder.generate();

        return new ESExpression(code);
    }

    #parseCollectionToCode(tokenList: TokenList, openId: string, closeId: string): Coder
    {
        let token = tokenList.current;

        const coder = new Coder([token]);

        token = tokenList.step(); // Read away the open

        while (tokenList.notAtEnd())
        {
            if (token.hasValue(openId))
            {
                const collection = this.#parseCollectionToCode(tokenList, openId, closeId);

                coder.merge(collection);
                
                token = tokenList.current;

                continue;
            }
            else if (token.hasValue(closeId))
            {
                tokenList.step(); // Read away the close

                coder.append(token);

                return coder;
            }

            coder.append(token);
            
            token = tokenList.step();
        }

        return coder;
    }

    #peekAfterCollection(tokenList: TokenList, openId: string, closeId: string): Token | undefined
    {
        const start = tokenList.position;

        this.#parseCollectionToCode(tokenList, openId, closeId);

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
        // Based on the length, because the end of the last token isn't reliable (BUG-22)
        const last = tokenList.get(tokenList.size - 1);

        return last !== undefined ? last.start + last.value.length : 0;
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
