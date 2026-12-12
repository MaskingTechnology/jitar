
import { describe, expect, it } from 'vitest';

import { FileNotFound } from '@jitar/sourcing';

import ReadingResourcesFailed from '../../../src/source/resource/errors/ReadingResourcesFailed';

import { FILENAMES, RESOURCE_FILES, RESOURCE_READERS } from './fixtures';

const reader = RESOURCE_READERS.GENERAL;

describe('source/resource/Reader', () =>
{
    describe('.readAll(filenames)', () =>
    {
        describe('resources', () =>
        {
            it('should add the .js extension to a resource module without an extension', async () =>
            {
                const resources = await reader.readAll([RESOURCE_FILES.DOMAIN]);

                expect(resources.isResourceModule(FILENAMES.ACCOUNT)).toBeTruthy();
            });

            it('should keep the extension of a resource module that already has one', async () =>
            {
                const resources = await reader.readAll([RESOURCE_FILES.DOMAIN]);

                expect(resources.isResourceModule(FILENAMES.PAYMENT)).toBeTruthy();
            });

            it('should normalize the Windows path separator of a resource module', async () =>
            {
                const resources = await reader.readAll([RESOURCE_FILES.DOMAIN]);

                expect(resources.isResourceModule(FILENAMES.TRANSFER)).toBeTruthy();
            });

            it('should resolve a folder to its index module', async () =>
            {
                const resources = await reader.readAll([RESOURCE_FILES.SHOP]);

                expect(resources.isResourceModule(FILENAMES.SHOP_INDEX)).toBeTruthy();
                expect(resources.isResourceModule(FILENAMES.SHOP)).toBeFalsy();
            });

            it('should read the resource modules of every resource file', async () =>
            {
                const resources = await reader.readAll([RESOURCE_FILES.DOMAIN, RESOURCE_FILES.SHOP]);

                expect(resources.isResourceModule(FILENAMES.ACCOUNT)).toBeTruthy();
                expect(resources.isResourceModule(FILENAMES.SHOP_INDEX)).toBeTruthy();
            });

            it('should not mark a module that is not listed as a resource module', async () =>
            {
                const resources = await reader.readAll([RESOURCE_FILES.DOMAIN]);

                expect(resources.isResourceModule(FILENAMES.UNLISTED)).toBeFalsy();
            });

            it('should read an empty resources list without resource files', async () =>
            {
                const resources = await reader.readAll([]);

                expect(resources.isResourceModule(FILENAMES.ACCOUNT)).toBeFalsy();
            });

            // TODO: Add tests for resource modules with a leading slash once the file manager accepts them
        });

        describe('errors', () =>
        {
            it('should throw a reading resources failed error when the resource file does not exist', async () =>
            {
                const promise = reader.readAll([RESOURCE_FILES.MISSING]);

                await expect(promise).rejects.toEqual(new ReadingResourcesFailed(RESOURCE_FILES.MISSING, new FileNotFound(RESOURCE_FILES.MISSING)));
            });

            it('should throw a reading resources failed error when the resource file is not valid JSON', async () =>
            {
                const promise = reader.readAll([RESOURCE_FILES.INVALID_JSON]);

                // The JSON parse message is engine specific, so only the type of the cause is checked.
                await expect(promise).rejects.toThrow(new ReadingResourcesFailed(RESOURCE_FILES.INVALID_JSON, undefined));
                await expect(promise).rejects.toHaveProperty('cause', expect.any(SyntaxError));
            });
        });
    });
});
