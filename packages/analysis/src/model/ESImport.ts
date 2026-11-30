
import type ESModuleMember from './ESModuleMember.js';
import ESStatement from './ESStatement.js';

const NAMESPACE_IDENTIFIER = '*';
const DEFAULT_IDENTIFIER = 'default';

export default class ESImport extends ESStatement
{
    members: ESModuleMember[];
    from: string;

    constructor(members: ESModuleMember[], from: string)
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

    clone(): ESImport
    {
        const members = this.members.map(member => member.clone());

        return new ESImport(members, this.from);
    }

    toString(): string
    {
        if (this.members.length === 0)
        {
            return `import '${this.from}';`;
        }

        const namespace = this.members.find(member => member.identifier === NAMESPACE_IDENTIFIER);

        if (namespace !== undefined)
        {
            return this.#toNamespaceString(namespace);
        }

        const members = this.members.map(member => member.toString());

        return `import {${members.join(',')}} from '${this.from}';`;
    }

    #toNamespaceString(namespace: ESModuleMember): string
    {
        // A namespace import can't be placed within braces, and can only be
        // combined with a default import (import name, * as all from 'module').

        const defaultMember = this.members.find(member => member.identifier === DEFAULT_IDENTIFIER);

        const members = defaultMember !== undefined
            ? [defaultMember.alias, `* as ${namespace.alias}`]
            : [`* as ${namespace.alias}`];

        return `import ${members.join(',')} from '${this.from}';`;
    }
}
