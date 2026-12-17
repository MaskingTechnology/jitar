
import { describe, expect, it } from 'vitest';

import PathHelper from '../../src/utils/PathHelper';

import { FILENAMES, FOLDERS } from './fixtures';

const pathHelper = new PathHelper();

describe('utils/PathHelper', () =>
{
    describe('.isRelative(filename)', () =>
    {
        it('should accept relative filenames', () =>
        {
            expect(pathHelper.isRelative('./greet')).toBeTruthy();
            expect(pathHelper.isRelative('../greet')).toBeTruthy();
        });

        it('should not accept other filenames', () =>
        {
            expect(pathHelper.isRelative('/greet')).toBeFalsy();
            expect(pathHelper.isRelative('greet')).toBeFalsy();
            expect(pathHelper.isRelative('.greet')).toBeFalsy();
        });
    });

    describe('.isScript(filename)', () =>
    {
        it.each(FILENAMES.SCRIPTS)('should accept %s', filename =>
        {
            expect(pathHelper.isScript(filename)).toBeTruthy();
        });

        it.each(FILENAMES.NON_SCRIPTS)('should not accept %s', filename =>
        {
            expect(pathHelper.isScript(filename)).toBeFalsy();
        });
    });

    describe('.isPackageFile(filename)', () =>
    {
        it('should accept a file in the packages folder', () =>
        {
            expect(pathHelper.isPackageFile(FILENAMES.PACKAGE)).toBeTruthy();
        });

        it('should not accept other files', () =>
        {
            expect(pathHelper.isPackageFile(FILENAMES.APP)).toBeFalsy();
            expect(pathHelper.isPackageFile(FILENAMES.PACKAGE_PREFIXED)).toBeFalsy();
        });
    });

    describe('.isInsideFolder(filename, folder)', () =>
    {
        it('should accept a file inside the folder', () =>
        {
            expect(pathHelper.isInsideFolder(FILENAMES.APP, FOLDERS.APP)).toBeTruthy();
            expect(pathHelper.isInsideFolder(FILENAMES.APP, FOLDERS.APP_TRAILING_SLASH)).toBeTruthy();
        });

        it('should not accept a file in a folder with the same prefix', () =>
        {
            expect(pathHelper.isInsideFolder(FILENAMES.PREFIXED, FOLDERS.APP)).toBeFalsy();
        });
    });

    describe('.containsFolder(parent, folder)', () =>
    {
        it('should accept the same folder and its subfolders', () =>
        {
            expect(pathHelper.containsFolder(FOLDERS.SOURCE, FOLDERS.SOURCE)).toBeTruthy();
            expect(pathHelper.containsFolder(FOLDERS.SOURCE, FOLDERS.APP)).toBeTruthy();
        });

        it('should not accept a parent folder', () =>
        {
            expect(pathHelper.containsFolder(FOLDERS.APP, FOLDERS.SOURCE)).toBeFalsy();
        });
    });

    describe('.toCompiledFilename(filename)', () =>
    {
        it('should replace the extension', () =>
        {
            expect(pathHelper.toCompiledFilename('domain/greet.ts')).toBe('domain/greet.js');
            expect(pathHelper.toCompiledFilename('domain/greet.tsx')).toBe('domain/greet.js');
            expect(pathHelper.toCompiledFilename('domain/greet.mts')).toBe('domain/greet.mjs');
            expect(pathHelper.toCompiledFilename('domain/greet.cts')).toBe('domain/greet.cjs');
        });

        it('should only replace the extension at the end', () =>
        {
            expect(pathHelper.toCompiledFilename('tools.ts-utils/convert.ts')).toBe('tools.ts-utils/convert.js');
        });
    });
});
