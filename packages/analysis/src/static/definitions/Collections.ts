
import Groups from './Groups';
import Lists from './Lists';
import Scopes from './Scopes';

// Collections are code parts between an open and a close token that can be nested: (...), [...] and {...}

const Collections =
{
    GROUP: Groups,
    LIST: Lists,
    SCOPE: Scopes
} as const;

type Collection = typeof Collections[keyof typeof Collections];

const COLLECTION_VALUES: Collection[] = Object.values(Collections);

function getCollection(open: string): Collection | undefined
{
    return COLLECTION_VALUES.find(collection => collection.OPEN === open);
}

function isCollectionOpen(value: string): boolean
{
    return getCollection(value) !== undefined;
}

export default Collections;
export type { Collection };
export { getCollection, isCollectionOpen };
