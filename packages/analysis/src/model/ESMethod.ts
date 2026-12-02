
import type ESBlock from './ESBlock';
import type ESParameter from './ESParameter';
import ESClassElement from './ESClassElement';

export default class ESMethod extends ESClassElement
{
    parameters: ESParameter[];
    body: ESBlock;
    isAsync: boolean;

    constructor(identifier: string, isStatic: boolean, isPrivate: boolean, parameters: ESParameter[], body: ESBlock, isAsync = false)
    {
        super(identifier, isStatic, isPrivate);

        this.parameters = parameters;
        this.body = body;
        this.isAsync = isAsync;
    }

    clone(): ESMethod
    {
        const parameters = this.parameters.map(parameter => parameter.clone());
        const body = this.body.clone();

        return new ESMethod(this.identifier, this.isStatic, this.isPrivate, parameters, body, this.isAsync);
    }

    toString(): string
    {
        const prefix = this.isStatic ? 'static ' : '';
        const hash = this.isPrivate ? '#' : '';
        const async = this.isAsync ? 'async ' : '';
        const parameters = this.parameters.map((parameter) => parameter.toString());
        const body = this.body.toString();

        return `${prefix}${async}${hash}${this.identifier}(${parameters.join(',')})${body}`;
    }
}
