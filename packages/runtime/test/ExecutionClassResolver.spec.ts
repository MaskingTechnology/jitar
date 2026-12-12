
import { describe, expect, it } from 'vitest';

import { CLASSES, CLASS_RESOLVERS } from './fixtures';

const classResolver = CLASS_RESOLVERS.GENERAL;

describe('ExecutionClassResolver', () =>
{
    describe('.resolveKey(clazz)', () =>
    {
        it('should resolve the fqn of a known class', () =>
        {
            const key = classResolver.resolveKey(CLASSES.PERSON.implementation);

            expect(key).toBe(CLASSES.PERSON.fqn);
        });

        it('should not resolve the fqn of an unknown class', () =>
        {
            const key = classResolver.resolveKey(CLASSES.UNKNOWN_IMPLEMENTATION);

            expect(key).toBeUndefined();
        });
    });

    describe('.resolveClass(key)', () =>
    {
        it('should resolve the implementation of a known fqn', () =>
        {
            const clazz = classResolver.resolveClass(CLASSES.PERSON.fqn);

            expect(clazz).toBe(CLASSES.PERSON.implementation);
        });

        it('should not resolve the implementation of an unknown fqn', () =>
        {
            const clazz = classResolver.resolveClass(CLASSES.UNKNOWN_FQN);

            expect(clazz).toBeUndefined();
        });
    });
});
