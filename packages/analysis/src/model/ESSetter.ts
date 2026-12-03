
import ESClassElement from './ESClassElement';
import type ESBlock from './ESBlock';
import type ESParameter from './ESParameter';

export default class ESSetter extends ESClassElement
{
    parameter: ESParameter;
    body: ESBlock;

    constructor(key: string, isStatic: boolean, isPrivate: boolean, parameter: ESParameter, body: ESBlock)
    {
        super(key, isStatic, isPrivate);

        this.parameter = parameter;
        this.body = body;
    }

    clone(): ESSetter
    {
        const parameter = this.parameter.clone();
        const body = this.body.clone();

        return new ESSetter(this.key, this.isStatic, this.isPrivate, parameter, body);
    }

    toString(): string
    {
        const prefix = this.isStatic ? 'static ' : '';
        const hash = this.isPrivate ? '#' : '';
        const parameter = this.parameter.toString();
        const body = this.body.toString();

        return `${prefix}set ${hash}${this.key}(${parameter})${body}`;
    }
}
