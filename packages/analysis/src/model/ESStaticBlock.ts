
import type ESBlock from './ESBlock';
import ESClassElement from './ESClassElement';

export default class ESStaticBlock extends ESClassElement
{
    body: ESBlock;

    constructor(body: ESBlock)
    {
        // Static blocks have no name, the empty identifier can't collide with other members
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
