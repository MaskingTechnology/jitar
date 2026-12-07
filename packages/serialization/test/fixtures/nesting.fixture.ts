
const maximumDepth = 4;

const cyclicObject: Record<string, unknown> = { a: 1 };
cyclicObject.self = cyclicObject;

const cyclicArray: unknown[] = [1];
cyclicArray.push(cyclicArray);

const cyclicMap = new Map<string, unknown>();
cyclicMap.set('self', cyclicMap);

// The cycle runs through a child object, so it isn't directly self-referencing
const indirectParent: Record<string, unknown> = { name: 'parent' };
const indirectChild: Record<string, unknown> = { name: 'child', parent: indirectParent };
indirectParent.child = indirectChild;

// The same object in two places is a shared reference, not a cycle
const shared = { a: 1 };
const sharedReference = { first: shared, second: [shared] };
const sharedReferenceSerialized = { first: { a: 1 }, second: [{ a: 1 }] };

// Four nested objects reach the maximum depth, five exceed it
const atMaximumDepth = { a: { b: { c: { d: 1 } } } };
const overMaximumDepth = { a: { b: { c: { d: { e: 1 } } } } };

export const NESTING =
{
    MAXIMUM_DEPTH: maximumDepth,
    CYCLIC_OBJECT: cyclicObject,
    CYCLIC_ARRAY: cyclicArray,
    CYCLIC_MAP: cyclicMap,
    CYCLIC_INDIRECT: indirectParent,
    SHARED_REFERENCE: sharedReference,
    SHARED_REFERENCE_SERIALIZED: sharedReferenceSerialized,
    AT_MAXIMUM_DEPTH: atMaximumDepth,
    OVER_MAXIMUM_DEPTH: overMaximumDepth
};
