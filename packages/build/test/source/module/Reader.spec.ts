
import { describe, expect, it } from 'vitest';

import { FileNotFound } from '@jitar/sourcing';

import ReadingModuleFailed from '../../../src/source/module/errors/ReadingModuleFailed';

import { FILENAMES, MODULE_READERS } from './fixtures';

const reader = MODULE_READERS.GENERAL;

describe('source/module/Reader', () =>
{
    describe('.read(filename)', () =>
    {
        // The rewriting of locations is covered by the location rewriter tests

        it('should read a module with its filename relative to the source folder', async () =>
        {
            const module = await reader.read(FILENAMES.GREETING);

            expect(module.filename).toBe(FILENAMES.GREETING);
            expect(module.model.getFunction('greet')).toBeDefined();
        });

        it('should rewrite the import locations of the module', async () =>
        {
            const module = await reader.read(FILENAMES.GREETING);

            expect(module.model.imports[0].from).toBe('./config/index.js');
        });

        it('should throw a reading module failed error when the module does not exist', async () =>
        {
            const promise = reader.read(FILENAMES.MISSING);

            await expect(promise).rejects.toEqual(new ReadingModuleFailed(FILENAMES.MISSING, new FileNotFound(FILENAMES.MISSING)));
        });

        it('should throw a reading module failed error when the module cannot be parsed', async () =>
        {
            const promise = reader.read(FILENAMES.INVALID);

            // The parse errors are not exported by the analysis package, so only the type of the cause is checked.
            await expect(promise).rejects.toThrow(new ReadingModuleFailed(FILENAMES.INVALID, undefined));
            await expect(promise).rejects.toHaveProperty('cause', expect.any(Error));
            await expect(promise).rejects.not.toHaveProperty('cause', expect.any(FileNotFound));
        });
    });

    describe('.readAll(filenames)', () =>
    {
        it('should read every module into a repository', async () =>
        {
            const repository = await reader.readAll([FILENAMES.GREETING, FILENAMES.FAREWELL]);

            expect(repository.modules).toHaveLength(2);
            expect(repository.get(FILENAMES.GREETING)).toBeDefined();
            expect(repository.get(FILENAMES.FAREWELL)).toBeDefined();
        });

        it('should read an empty repository without filenames', async () =>
        {
            const repository = await reader.readAll([]);

            expect(repository.modules).toHaveLength(0);
        });
    });
});
