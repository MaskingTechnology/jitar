
import BindingKinds from './definitions/BindingKinds';

import type ESBindingProperty from './ESBindingProperty';
import type ESBindingRest from './ESBindingRest';

export type ObjectBindingProperty = ESBindingProperty | ESBindingRest;

export default class ESObjectBindingPattern
{
    readonly kind = BindingKinds.OBJECT;

    // A rest property is the last property
    properties: ObjectBindingProperty[];

    constructor(properties: ObjectBindingProperty[])
    {
        this.properties = properties;
    }

    get identifiers() { return this.properties.flatMap((property): string[] => property.identifiers); }

    clone(): ESObjectBindingPattern
    {
        const properties = this.properties.map(property => property.clone());

        return new ESObjectBindingPattern(properties);
    }

    toString(): string
    {
        const properties = this.properties.map(property => property.toString());

        return `{${properties.join(',')}}`;
    }
}
