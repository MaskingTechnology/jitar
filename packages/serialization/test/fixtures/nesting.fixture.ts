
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
const serializedShared = { serialized: true, name: 'Object', entries: { a: 1 } };
const sharedReferenceSerialized = { serialized: true, name: 'Object', entries: { first: serializedShared, second: [serializedShared] } };

// Four nested objects reach the maximum depth, five exceed it
const atMaximumDepth = { a: { b: { c: { d: 1 } } } };
const overMaximumDepth = { a: { b: { c: { d: { e: 1 } } } } };

// Wraps entries in the serialized form of a plain object
const serializeObject = (entries: Record<string, unknown>) => ({ serialized: true, name: 'Object', entries });

const atMaximumDepthSerialized = serializeObject({ a: serializeObject({ b: serializeObject({ c: serializeObject({ d: 1 }) }) }) });
const overMaximumDepthSerialized = serializeObject({ a: serializeObject({ b: serializeObject({ c: serializeObject({ d: serializeObject({ e: 1 }) }) }) }) });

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
    AT_MAXIMUM_DEPTH_SERIALIZED: atMaximumDepthSerialized,
    OVER_MAXIMUM_DEPTH: overMaximumDepth,
    OVER_MAXIMUM_DEPTH_SERIALIZED: overMaximumDepthSerialized
};
