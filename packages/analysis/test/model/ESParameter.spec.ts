
import { describe, expect, it } from 'vitest';

import { ESParameter } from '../../src/model';

import { PARAMETERS } from './fixtures';

const initializedParameter = PARAMETERS.INITIALIZED;

describe('model/ESParameter', () =>
{
    describe('.clone()', () =>
    {
        it('should clone into a parameter', () =>
        {
            const clone = initializedParameter.clone();

            expect(clone).toBeInstanceOf(ESParameter);
            expect(clone).toStrictEqual(initializedParameter);
        });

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
