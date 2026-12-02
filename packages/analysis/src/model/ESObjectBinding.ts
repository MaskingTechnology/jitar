
import type ESBindingProperty from './ESBindingProperty';
import type ESRestBinding from './ESRestBinding';

export type ObjectBindingProperty = ESBindingProperty | ESRestBinding;

export default class ESObjectBinding
{
    readonly kind = 'object';

    // A rest property is the last property
    properties: ObjectBindingProperty[];

    constructor(properties: ObjectBindingProperty[])
    {
        this.properties = properties;
    }

    get identifiers(): string[] { return this.properties.flatMap(property => property.identifiers); }

    clone(): ESObjectBinding
    {
        const properties = this.properties.map(property => property.clone());

        return new ESObjectBinding(properties);
    }

    toString(): string
    {
        const properties = this.properties.map(property => property.toString());

        return `{${properties.join(',')}}`;
    }
}
