
import { describe, expect, it } from 'vitest';

import { PARAMETERS } from './fixtures';

const initializedParameter = PARAMETERS.INITIALIZED;

describe('model/ESParameter', () =>
{
    describe('.clone()', () =>
    {
        // TODO: Add tests for the type of the clone once BUG-17 is fixed

        it('should clone the parameter with its binding and initializer', () =>
        {
            const clone = initializedParameter.clone();

            expect(clone).not.toBe(initializedParameter);
            expect(clone).toEqual(initializedParameter);
            expect(clone.binding).not.toBe(initializedParameter.binding);
            expect(clone.initializer).not.toBe(initializedParameter.initializer);
        });
    });

    // .toString() is inherited from ESBindingElement and tested there
});
