
import ESExport from './ESExport';
import ESImport from './ESImport';
import ESExpression from './ESExpression';
import type ESDeclaration from './ESDeclaration';
import ESArrowFunction from './ESArrowFunction';
import ESClass from './ESClass';
import ESFunction from './ESFunction';
import ESVariable from './ESVariable';
import type ESStatement from './ESStatement';

function isDeclaration(statement: ESStatement): statement is ESDeclaration
{
    if (statement instanceof ESVariable)
    {
        return true;
    }

    // Arrow functions and anonymous functions and classes are expressions
    const isNamedFunction = statement instanceof ESFunction
        && statement instanceof ESArrowFunction === false
        && statement.identifier !== undefined;

    const isNamedClass = statement instanceof ESClass
        && statement.identifier !== undefined;

    return isNamedFunction || isNamedClass;
}

export default class ESModule
{
    statements: ESStatement[];

    constructor(statements: ESStatement[])
    {
        this.statements = statements;
    }

    get exports() { return this.statements.filter(statement => statement instanceof ESExport); }

    get imports() { return this.statements.filter(statement => statement instanceof ESImport); }

    get expressions() { return this.statements.filter(statement => statement instanceof ESExpression); }

    get declarations() { return this.statements.filter(isDeclaration); }

    get variables() { return this.statements.filter(statement => statement instanceof ESVariable); }

    get functions() { return this.statements.filter(statement => statement instanceof ESFunction); }

    get classes() { return this.statements.filter(statement => statement instanceof ESClass); }

    get exported(): ESDeclaration[]
    {
        const declarations: ESDeclaration[] = [];

        for (const entry of this.exports)
        {
            if (entry.from !== undefined)
            {
                // Re-exports refer to declarations of another module
                continue;
            }

            for (const specifier of entry.specifiers)
            {
                const declaration = specifier.local !== undefined
                    ? this.getDeclaration(specifier.local)
                    : undefined;

                if (declaration === undefined || declarations.includes(declaration))
                {
                    // A destructuring declaration can be exported by multiple specifiers
                    continue;
                }

                declarations.push(declaration);
            }
        }

        return declarations;
    }

    get exportedVariables() { return this.exported.filter(declaration => declaration instanceof ESVariable); }

    get exportedFunctions() { return this.exported.filter(declaration => declaration instanceof ESFunction); }

    get exportedClasses() { return this.exported.filter(declaration => declaration instanceof ESClass); }
    
    // Finds the export statement that exports the given name
    getExport(exported: string): ESExport | undefined
    {
        return this.exports.find(entry => entry.hasSpecifier(exported));
    }

    // Finds the import statement that binds the given local name
    getImport(local: string): ESImport | undefined
    {
        return this.imports.find(entry => entry.hasSpecifier(local));
    }

    hasDeclaration(identifier: string): boolean
    {
        return this.declarations.some(entry => entry.is(identifier));
    }

    getDeclaration(identifier: string): ESDeclaration | undefined
    {
        return this.declarations.find(entry => entry.is(identifier));
    }

    hasVariable(identifier: string): boolean
    {
        return this.variables.some(entry => entry.is(identifier));
    }

    getVariable(identifier: string): ESVariable | undefined
    {
        return this.variables.find(entry => entry.is(identifier));
    }

    hasFunction(identifier: string): boolean
    {
        return this.functions.some(entry => entry.is(identifier));
    }

    getFunction(identifier: string): ESFunction | undefined
    {
        return this.functions.find(entry => entry.is(identifier));
    }

    hasClass(identifier: string): boolean
    {
        return this.classes.some(entry => entry.is(identifier));
    }

    getClass(identifier: string): ESClass | undefined
    {
        return this.classes.find(entry => entry.is(identifier));
    }

    clone(): ESModule
    {
        const statements = this.statements.map(statement => statement.clone());

        return new ESModule(statements);
    }

    toString(): string
    {
        return this.statements
            .map(statement => statement.toString(true))
            .join('\n');
    }
}
