
import ESClassElement from './ESClassElement';
import type ESBlock from './ESBlock';

export default class ESStaticBlock extends ESClassElement
{
    body: ESBlock;

    constructor(body: ESBlock)
    {
        // Static blocks have no name, the empty key can't collide with other elements
        super('', true, false);

        this.body = body;
    }

    clone(): ESStaticBlock
    {
        return new ESStaticBlock(this.body.clone());
    }

    toString(): string
    {
        return `static ${this.body.toString()}`;
    }
}
