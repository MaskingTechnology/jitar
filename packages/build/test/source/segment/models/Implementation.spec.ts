
import { describe, expect, it } from 'vitest';

import { IMPLEMENTATIONS } from './fixtures';

describe('source/segment/models/Implementation', () =>
{
    describe('.isSame(other)', () =>
    {
        it('should be the same as an implementation of the same declaration with the same configuration', () =>
        {
            const isSame = IMPLEMENTATIONS.BALANCE.isSame(IMPLEMENTATIONS.BALANCE_COPY);

            expect(isSame).toBeTruthy();
        });

        it.each([
            ['fqn', IMPLEMENTATIONS.BALANCE_OTHER_FQN],
            ['version', IMPLEMENTATIONS.BALANCE_OTHER_VERSION],
            ['access', IMPLEMENTATIONS.BALANCE_OTHER_ACCESS],
            ['declaration', IMPLEMENTATIONS.BALANCE_OTHER_MODEL]
        ])('should not be the same as an implementation with a different %s', (_, other) =>
        {
            const isSame = IMPLEMENTATIONS.BALANCE.isSame(other);

            expect(isSame).toBeFalsy();
        });
    });
});
