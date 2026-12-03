
import ESClassElement from './ESClassElement';
import type ESBlock from './ESBlock';

export default class ESGetter extends ESClassElement
{
    body: ESBlock;

    constructor(key: string, isStatic: boolean, isPrivate: boolean, body: ESBlock)
    {
        super(key, isStatic, isPrivate);

        this.body = body;
    }

    clone(): ESGetter
    {
        const body = this.body.clone();

        return new ESGetter(this.key, this.isStatic, this.isPrivate, body);
    }

    toString(): string
    {
        const prefix = this.isStatic ? 'static ' : '';
        const hash = this.isPrivate ? '#' : '';
        const body = this.body.toString();

        return `${prefix}get ${hash}${this.key}()${body}`;
    }
}
