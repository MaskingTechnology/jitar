
import { describe, expect, it } from 'vitest';

import TrustKeyComparer from '../../../src/common/utils/TrustKeyComparer';

import { VALUES } from '../../fixtures';

const comparer = new TrustKeyComparer();

describe('common/utils/TrustKeyComparer', () =>
{
    describe('.equals(first, second)', () =>
    {
        it('should match equal keys', () =>
        {
            const equal = comparer.equals(VALUES.TRUST_KEY, VALUES.TRUST_KEY);

            expect(equal).toBeTruthy();
        });

        it('should not match keys of the same length that differ', () =>
        {
            const equal = comparer.equals('ABCD', 'ABCE');

            expect(equal).toBeFalsy();
        });

        it('should not match keys of a different length', () =>
        {
            const equal = comparer.equals(VALUES.TRUST_KEY, `${VALUES.TRUST_KEY}X`);

            expect(equal).toBeFalsy();
        });

        it('should not match a key with an empty key', () =>
        {
            const equal = comparer.equals(VALUES.TRUST_KEY, '');

            expect(equal).toBeFalsy();
        });

        it('should not match a key with a missing key', () =>
        {
            const firstMissing = comparer.equals(undefined, VALUES.TRUST_KEY);
            const secondMissing = comparer.equals(VALUES.TRUST_KEY, undefined);

            expect(firstMissing).toBeFalsy();
            expect(secondMissing).toBeFalsy();
        });

        it('should match two missing keys', () =>
        {
            const equal = comparer.equals(undefined, undefined);

            expect(equal).toBeTruthy();
        });
    });
});
