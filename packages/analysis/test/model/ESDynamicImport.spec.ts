
import { describe, expect, it } from 'vitest';

import { ESDynamicImport, ESImport } from '../../src/model';

import { DYNAMIC_IMPORTS } from './fixtures';

const plainDynamicImport = DYNAMIC_IMPORTS.PLAIN;
const chainedDynamicImport = DYNAMIC_IMPORTS.CHAINED;

describe('model/ESDynamicImport', () =>
{
    describe('.specifiers', () =>
    {
        it('should be an import without specifiers', () =>
        {
            expect(plainDynamicImport).toBeInstanceOf(ESImport);
            expect(plainDynamicImport.specifiers).toHaveLength(0);
        });
    });

    describe('.clone()', () =>
    {
        it('should clone into a dynamic import with its chain', () =>
        {
            const clone = chainedDynamicImport.clone();

            expect(clone).toBeInstanceOf(ESDynamicImport);
            expect(clone).not.toBe(chainedDynamicImport);
            expect(clone).toStrictEqual(chainedDynamicImport);
            expect(clone.chain).not.toBe(chainedDynamicImport.chain);
        });

        it('should clone a dynamic import without chain', () =>
        {
            const clone = plainDynamicImport.clone();

            expect(clone).toBeInstanceOf(ESDynamicImport);
            expect(clone.chain).toBeUndefined();
        });
    });

    describe('.toString()', () =>
    {
        it('should print a dynamic import', () =>
        {
            const result = plainDynamicImport.toString();

            expect(result).toBe('import(\'./module.js\');');
        });

        it('should print a dynamic import with its chain', () =>
        {
            const result = chainedDynamicImport.toString();

            expect(result).toBe('import(\'./module.js\').then(module=>module.run());');
        });

        it('should print the changed source of a clone', () =>
        {
            const clone = chainedDynamicImport.clone();
            clone.from = './module.remote.js';

            expect(clone.toString()).toBe('import(\'./module.remote.js\').then(module=>module.run());');
        });
    });
});
