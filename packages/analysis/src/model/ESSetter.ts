
import type ESBlock from './ESBlock';
import type ESParameter from './ESParameter';
import ESClassElement from './ESClassElement';

export default class ESSetter extends ESClassElement
{
    parameter: ESParameter;
    body: ESBlock;

    constructor(identifier: string, isStatic: boolean, isPrivate: boolean, parameter: ESParameter, body: ESBlock)
    {
        super(identifier, isStatic, isPrivate);

        this.parameter = parameter;
        this.body = body;
    }

    clone(): ESSetter
    {
        const parameter = this.parameter.clone();
        const body = this.body.clone();

        return new ESSetter(this.identifier, this.isStatic, this.isPrivate, parameter, body);
    }

    toString(): string
    {
        const prefix = this.isStatic ? 'static ' : '';
        const hash = this.isPrivate ? '#' : '';
        const parameter = this.parameter.toString();
        const body = this.body.toString();

        return `${prefix}set ${hash}${this.identifier}(${parameter})${body}`;
    }
}
