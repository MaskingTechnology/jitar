
import type ESBlock from './ESBlock';
import ESClassMember from './ESClassMember';

export default class ESStaticBlock extends ESClassMember
{
    body: ESBlock;

    constructor(body: ESBlock)
    {
        // Static blocks have no name, the empty identifier can't collide with other members
        super('', 'public', 'static');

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
