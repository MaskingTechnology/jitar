
import type ESBlock from './ESBlock';
import type ESParameter from './ESParameter';
import ESStatement from './ESStatement';

export default class ESFunction extends ESStatement
{
    // Undefined for anonymous function expressions and arrow functions
    identifier: string | undefined;
    parameters: ESParameter[];
    body: ESBlock;
    isAsync: boolean;

    constructor(identifier: string | undefined, parameters: ESParameter[], body: ESBlock, isAsync = false)
    {
        super();

        this.identifier = identifier;
        this.parameters = parameters;
        this.body = body;
        this.isAsync = isAsync;
    }

    // The names declared by the function, the same for all declarations (see ESVariable)
    get identifiers(): string[] { return this.identifier !== undefined ? [this.identifier] : []; }

    is(identifier: string): boolean
    {
        return this.identifier === identifier;
    }

    clone(): ESFunction
    {
        const parameters = this.parameters.map(parameter => parameter.clone());
        const body = this.body.clone();

        return new ESFunction(this.identifier, parameters, body, this.isAsync);
    }

    toString(): string
    {
        const prefix = this.isAsync ? 'async ' : '';
        const identifier = this.identifier !== undefined ? ` ${this.identifier}` : '';
        const parameters = this.parameters.map((parameter) => parameter.toString());
        const body = this.body.toString();

        return `${prefix}function${identifier}(${parameters.join(',')})${body}`;
    }
}
