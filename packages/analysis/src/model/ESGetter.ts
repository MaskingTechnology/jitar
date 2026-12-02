
import type ESBlock from './ESBlock';
import ESClassElement from './ESClassElement';

export default class ESGetter extends ESClassElement
{
    body: ESBlock;

    constructor(identifier: string, isStatic: boolean, isPrivate: boolean, body: ESBlock)
    {
        super(identifier, isStatic, isPrivate);

        this.body = body;
    }

    clone(): ESGetter
    {
        const body = this.body.clone();

        return new ESGetter(this.identifier, this.isStatic, this.isPrivate, body);
    }

    toString(): string
    {
        const prefix = this.isStatic ? 'static ' : '';
        const hash = this.isPrivate ? '#' : '';
        const body = this.body.toString();

        return `${prefix}get ${hash}${this.identifier}()${body}`;
    }
}
