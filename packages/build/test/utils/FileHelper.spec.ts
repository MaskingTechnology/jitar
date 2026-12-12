
import { describe, expect, it } from 'vitest';

import MissingExtension from '../../src/utils/errors/MissingExtension';
import FileHelper from '../../src/utils/FileHelper';

import { PATHS } from './fixtures';

const fileHelper = new FileHelper();

describe('utils/FileHelper', () =>
{
    describe('.translatePath(filename)', () =>
    {
        it('should resolve current and parent references', () =>
        {
            const translated = fileHelper.translatePath('domain/./model/../account.js');

            expect(translated).toBe(PATHS.MODULE);
        });

        it('should keep segments with whitespace as they are', () =>
        {
            const translated = fileHelper.translatePath(PATHS.WHITESPACE);

            expect(translated).toBe(PATHS.WHITESPACE);
        });

        it('should keep parent references that go above the root', () =>
        {
            const translated = fileHelper.translatePath(PATHS.ABOVE_ROOT);

            expect(translated).toBe(PATHS.ABOVE_ROOT);
        });

        it('should keep all parent references that go above the root', () =>
        {
            const translated = fileHelper.translatePath(PATHS.FAR_ABOVE_ROOT);

            expect(translated).toBe('../../shared/utils.js');
        });
    });

    describe('.makePathRelative(absoluteFilename, relativeToPath)', () =>
    {
        it('should make a filename relative to its own path', () =>
        {
            const relative = fileHelper.makePathRelative(PATHS.MODULE, PATHS.MODULE_PATH);

            expect(relative).toBe('./account.js');
        });

        it('should make a filename relative to a sibling path', () =>
        {
            const relative = fileHelper.makePathRelative(PATHS.MODULE, 'webui');

            expect(relative).toBe('../domain/account.js');
        });

        it('should make a filename that is above the root relative to a path', () =>
        {
            const relative = fileHelper.makePathRelative('../shared/utils.js', PATHS.MODULE_PATH);

            expect(relative).toBe('../../shared/utils.js');
        });

        it('should return when the filename equals the path', () =>
        {
            const relative = fileHelper.makePathRelative(PATHS.DIRECTORY_MODULE, PATHS.DIRECTORY_MODULE);

            expect(relative).toBe('./');
        });
    });

    describe('.addSubExtension(filename, subExtension)', () =>
    {
        it('should add the sub extension before the .js extension', () =>
        {
            const filename = fileHelper.addSubExtension(PATHS.MODULE, 'remote');

            expect(filename).toBe('domain/account.remote.js');
        });

        it('should throw a missing extension error for a filename with another extension', () =>
        {
            const run = () => fileHelper.addSubExtension(PATHS.TYPESCRIPT_MODULE, 'remote');

            expect(run).toThrow(new MissingExtension(PATHS.TYPESCRIPT_MODULE));
        });

        it('should throw a missing extension error for a filename without an extension', () =>
        {
            const run = () => fileHelper.addSubExtension(PATHS.EXTENSIONLESS_MODULE, 'remote');

            expect(run).toThrow(new MissingExtension(PATHS.EXTENSIONLESS_MODULE));
        });
    });
});
