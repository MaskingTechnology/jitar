
import { describe, expect, it } from 'vitest';

import { PROCEDURES } from './fixtures';

describe('source/segment/models/Procedure', () =>
{
    describe('.isSame(other)', () =>
    {
        it('should be the same as a procedure with the same implementations', () =>
        {
            const isSame = PROCEDURES.BALANCE.isSame(PROCEDURES.BALANCE_COPY);

            expect(isSame).toBeTruthy();
        });

        it('should be the same as a procedure with the same implementations in a different order', () =>
        {
            const isSame = PROCEDURES.BALANCE_VERSIONS.isSame(PROCEDURES.BALANCE_VERSIONS_REVERSED);

            expect(isSame).toBeTruthy();
        });

        it.each([
            ['fqn', PROCEDURES.OTHER_FQN],
            ['number of implementations', PROCEDURES.BALANCE_VERSIONS],
            ['implementation', PROCEDURES.OTHER_IMPLEMENTATION]
        ])('should not be the same as a procedure with a different %s', (_, other) =>
        {
            const isSame = PROCEDURES.BALANCE.isSame(other);

            expect(isSame).toBeFalsy();
        });
    });
});
