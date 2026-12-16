
import { describe, expect, it } from 'vitest';

import SourceInsideViteRoot from '../src/errors/SourceInsideViteRoot';
import UnknownSourceModule from '../src/errors/UnknownSourceModule';

import { APPLICATION_ROOT, buildClient, CODE, ENTRIES } from './fixtures';

describe('viteJitar', () =>
{
    // TODO: Add tests for segments, middleware and the dev server

    describe('.configResolved(resolvedConfig)', () =>
    {
        it('should throw an error when the source root is inside the Vite root', async () =>
        {
            const promise = buildClient(ENTRIES.PROCEDURE, { viteRoot: '../../', projectRoot: './', sourceRoot: 'src' });

            const error = new SourceInsideViteRoot(`${APPLICATION_ROOT}/src`, APPLICATION_ROOT);
            await expect(promise).rejects.toThrow(error.message);
        });

        it('should throw an error when the source root is the Vite root', async () =>
        {
            const promise = buildClient(ENTRIES.PROCEDURE, { viteRoot: '../', projectRoot: '../', sourceRoot: '.' });

            const error = new SourceInsideViteRoot(`${APPLICATION_ROOT}/src`, `${APPLICATION_ROOT}/src`);
            await expect(promise).rejects.toThrow(error.message);
        });
    });

    describe('.load(id)', () =>
    {
        it('should replace a server procedure with a remote call', async () =>
        {
            const code = await buildClient(ENTRIES.PROCEDURE);

            expect(code).toContain(CODE.REMOTE_CALL);
            expect(code).not.toContain(CODE.SERVER);
        });

        it('should accept a source root without a trailing slash', async () =>
        {
            const code = await buildClient(ENTRIES.PROCEDURE, { sourceRoot: '..' });

            expect(code).toContain(CODE.REMOTE_CALL);
            expect(code).not.toContain(CODE.SERVER);
        });

        it('should replace a procedure in a TSX file', async () =>
        {
            const code = await buildClient(ENTRIES.TSX_PROCEDURE);

            expect(code).toContain(CODE.REMOTE_CALL);
            expect(code).not.toContain(CODE.SERVER);
        });

        it('should replace a procedure in a folder that shares its prefix with the app folder', async () =>
        {
            const code = await buildClient(ENTRIES.PREFIXED_FOLDER);

            expect(code).toContain(CODE.REMOTE_CALL);
            expect(code).not.toContain(CODE.SERVER);
        });

        it('should replace a procedure in a folder with an extension in its name', async () =>
        {
            const code = await buildClient(ENTRIES.EXTENSION_IN_FOLDER);

            expect(code).toContain(CODE.REMOTE_CALL);
            expect(code).not.toContain(CODE.SERVER);
        });

        it('should include the original code of an ignored module', async () =>
        {
            const code = await buildClient(ENTRIES.IGNORED);

            expect(code).toContain(CODE.SHARED);
        });

        // Vite adds its own information to the error, so only the message is compared

        it('should throw an error when a source module is not compiled', async () =>
        {
            const promise = buildClient(ENTRIES.NOT_COMPILED);

            await expect(promise).rejects.toThrow(new UnknownSourceModule('domain/forgotten.ts').message);
        });

        it('should throw an error when the project root is wrong', async () =>
        {
            const promise = buildClient(ENTRIES.PROCEDURE, { projectRoot: '../' });

            await expect(promise).rejects.toThrow(new UnknownSourceModule('domain/greet.ts').message);
        });
    });
});
