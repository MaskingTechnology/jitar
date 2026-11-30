
import type ESModuleMember from './ESModuleMember.js';
import ESStatement from './ESStatement.js';

const NAMESPACE_IDENTIFIER = '*';

export default class ESExport extends ESStatement
{
    members: ESModuleMember[];
    from: string | undefined;

    constructor(members: ESModuleMember[], from: string | undefined)
    {
        super();
        
        this.members = members;
        this.from = from;
    }

    hasMember(identifier: string): boolean
    {
        return this.members.some(member => member.is(identifier));
    }

    getMember(identifier: string): ESModuleMember | undefined
    {
        return this.members.find(member => member.is(identifier));
    }

    clone(): ESExport
    {
        const members = this.members.map(member => member.clone());

        return new ESExport(members, this.from);
    }

    toString(): string
    {
        const namespace = this.members.find(member => member.identifier === NAMESPACE_IDENTIFIER);

        if (namespace !== undefined)
        {
            // A namespace re-export can't be placed within braces (export * [as name] from 'module').

            const alias = namespace.alias !== undefined ? ` as ${namespace.alias}` : '';

            return `export *${alias} from '${this.from}';`;
        }

        const members = this.members.map(member => member.toString());
        const postfix = this.from ? ` from '${this.from}'` : '';

        return `export {${members.join(',')}}${postfix};`;
    }
}
