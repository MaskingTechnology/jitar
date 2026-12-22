
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import viteJitar from '../src';
import MissingOption from '../src/errors/MissingOption';
import SourceInsideViteRoot from '../src/errors/SourceInsideViteRoot';
import UnknownSourceModule from '../src/errors/UnknownSourceModule';

import { APPLICATION_FS_URL, APPLICATION_ROOT, buildClient, buildSources, CODE, CONFIGURATIONS, ENTRIES, ENVIRONMENT, JITAR_URL, MIDDLEWARE, openPage, PAGES, PLUGIN_CONFIGS, resolveClientConfig, SEGMENTS, startServer } from './fixtures';

describe('viteJitar', () =>
{
    describe('viteJitar(pluginConfig)', () =>
    {
        it('should create a plugin with only the required options', () =>
        {
            const plugin = viteJitar(PLUGIN_CONFIGS.VALID);

            expect(plugin.name).toBe('jitar-plugin-vite');
        });

        it('should throw an error when the project root is missing', () =>
        {
            const run = () => viteJitar(PLUGIN_CONFIGS.NO_PROJECT_ROOT);

            expect(run).toThrow(new MissingOption('projectRoot'));
        });

        it('should throw an error when the source root is missing', () =>
        {
            const run = () => viteJitar(PLUGIN_CONFIGS.NO_SOURCE_ROOT);

            expect(run).toThrow(new MissingOption('sourceRoot'));
        });

        it('should throw an error when the Jitar URL is missing', () =>
        {
            const run = () => viteJitar(PLUGIN_CONFIGS.NO_JITAR_URL);

            expect(run).toThrow(new MissingOption('jitarUrl'));
        });
    });

    describe('.config(userConfig)', () =>
    {
        it('should set the build target and the proxy by default', async () =>
        {
            const config = await resolveClientConfig();

            expect(config.build.target).toBe('esnext');
            expect(config.server.proxy).toEqual({ '/rpc': JITAR_URL });
        });

        it('should keep the build target of the user', async () =>
        {
            const config = await resolveClientConfig({ build: { target: ['chrome111', 'safari16.4'] } });

            expect(config.build.target).toEqual(['chrome111', 'safari16.4']);
        });

        it('should keep the RPC proxy of the user', async () =>
        {
            const proxy = { '/rpc': { target: 'https://example.com', changeOrigin: true } };

            const config = await resolveClientConfig({ server: { proxy } });

            expect(config.server.proxy).toEqual(proxy);
        });

        it('should add the RPC proxy to the other proxies of the user', async () =>
        {
            const config = await resolveClientConfig({ server: { proxy: { '/images': 'https://example.com' } } });

            expect(config.server.proxy).toEqual({ '/images': 'https://example.com', '/rpc': JITAR_URL });
        });
    });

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

        it('should accept an absolute project root', async () =>
        {
            const code = await buildClient(ENTRIES.PROCEDURE, { projectRoot: APPLICATION_ROOT });

            expect(code).toContain(CODE.REMOTE_CALL);
            expect(code).not.toContain(CODE.SERVER);
        });

        it('should accept an absolute source root', async () =>
        {
            const code = await buildClient(ENTRIES.PROCEDURE, { sourceRoot: `${APPLICATION_ROOT}/src` });

            expect(code).toContain(CODE.REMOTE_CALL);
            expect(code).not.toContain(CODE.SERVER);
        });

        it('should throw an error when an absolute source root is inside the Vite root', async () =>
        {
            const promise = buildClient(ENTRIES.PROCEDURE, { viteRoot: '../../', projectRoot: './', sourceRoot: `${APPLICATION_ROOT}/src` });

            const error = new SourceInsideViteRoot(`${APPLICATION_ROOT}/src`, APPLICATION_ROOT);
            await expect(promise).rejects.toThrow(error.message);
        });
    });

    describe('.buildStart()', () =>
    {
        // The environment file sets the variable in the process, so it must be restored

        beforeEach(() =>
        {
            vi.stubEnv(ENVIRONMENT.VARIABLE, undefined);
        });

        afterEach(() =>
        {
            vi.unstubAllEnvs();
        });

        it('should use the given configuration file', async () =>
        {
            const promise = buildClient(ENTRIES.IGNORED, { configurationFile: CONFIGURATIONS.STRICT });

            await expect(promise).rejects.toThrow(new UnknownSourceModule('domain/format.shared.ts').message);
        });

        it('should use the given environment file', async () =>
        {
            const code = await buildClient(ENTRIES.PROCEDURE, { configurationFile: CONFIGURATIONS.ENVIRONMENT, environmentFile: ENVIRONMENT.FILE });

            expect(code).toContain(CODE.REMOTE_CALL);
            expect(code).not.toContain(CODE.SERVER);
        });

        it('should throw an error when an environment variable is missing', async () =>
        {
            const promise = buildClient(ENTRIES.PROCEDURE, { configurationFile: CONFIGURATIONS.ENVIRONMENT });

            await expect(promise).rejects.toThrow(ENVIRONMENT.VARIABLE);
        });

        it('should throw an error when the configuration file does not exist', async () =>
        {
            const promise = buildClient(ENTRIES.PROCEDURE, { configurationFile: CONFIGURATIONS.UNKNOWN });

            await expect(promise).rejects.toThrow(CONFIGURATIONS.UNKNOWN);
        });

        it('should throw an error when the environment file does not exist', async () =>
        {
            const promise = buildClient(ENTRIES.PROCEDURE, { environmentFile: ENVIRONMENT.UNKNOWN_FILE });

            await expect(promise).rejects.toThrow(ENVIRONMENT.UNKNOWN_FILE);
        });
    });

    describe('.resolveId(id, importer)', () =>
    {
        it('should replace an import of jitar with the client', async () =>
        {
            const server = await startServer();

            try
            {
                const result = await server.transformRequest(`/${ENTRIES.RUNTIME}`);

                expect(result?.code).toContain(CODE.CLIENT_IMPORT);
            }
            finally
            {
                await server.close();
            }
        });

        it('should throw an error when a middleware does not exist', async () =>
        {
            const promise = buildClient(ENTRIES.PROCEDURE, { middleware: [MIDDLEWARE.UNKNOWN] });

            await expect(promise).rejects.toThrow('unknownMiddleware');
        });

        it('should include a remote call of an unsegmented module', async () =>
        {
            const code = await buildClient(ENTRIES.UNSEGMENTED);

            expect(code).toContain(`${CODE.REMOTE_CALL}"domain/greet"`);
            expect(code).not.toContain(CODE.SERVER);
        });

        it('should include a local call between procedures of a client segment', async () =>
        {
            const code = await buildClient(ENTRIES.CLIENT_PROCEDURE, { segments: [SEGMENTS.CLIENT] });

            expect(code).toContain(CODE.CLIENT);
            expect(code).not.toContain(`${CODE.REMOTE_CALL}"domain/product/price"`);
        });

        it('should include a client procedure only once', async () =>
        {
            const code = await buildClient(ENTRIES.CLIENT_PROCEDURE, { segments: [SEGMENTS.CLIENT] });

            expect(code.split(CODE.CLIENT)).toHaveLength(2);
        });

        it('should include a remote call from a client procedure to a server procedure', async () =>
        {
            const code = await buildClient(ENTRIES.CLIENT_PROCEDURE, { segments: [SEGMENTS.CLIENT] });

            expect(code).toContain(`${CODE.REMOTE_CALL}"domain/audit"`);
            expect(code).not.toContain(CODE.SERVER);
        });

        it('should include a segment module without members', async () =>
        {
            const code = await buildClient(ENTRIES.CLIENT_PROCEDURE, { segments: [SEGMENTS.CLIENT] });

            expect(code).toContain(CODE.SETUP);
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

        it('should include the original source of a client procedure', async () =>
        {
            const sources = await buildSources(ENTRIES.CLIENT_PROCEDURE, [], { segments: [SEGMENTS.CLIENT] });

            expect(sources).toContain('../../../domain/product.ts');
        });

        it('should throw an error when a segment does not exist', async () =>
        {
            const promise = buildClient(ENTRIES.PROCEDURE, { segments: [SEGMENTS.UNKNOWN] });

            await expect(promise).rejects.toThrow(`Application segment not found '${SEGMENTS.UNKNOWN}'`);
        });

        it('should replace a server procedure in the dev server', async () =>
        {
            const server = await startServer();

            try
            {
                const result = await server.transformRequest(`${APPLICATION_FS_URL}/src/domain/greet.ts`);

                expect(result?.code).toContain(CODE.REMOTE_CALL);
                expect(result?.code).not.toContain(CODE.SERVER);
            }
            finally
            {
                await server.close();
            }
        });

        it('should throw an error when a module has both client and server procedures', async () =>
        {
            const promise = buildClient(ENTRIES.MIXED, { segments: [SEGMENTS.WAREHOUSE] });

            await expect(promise).rejects.toThrow('domain/stock.js');
        });

        it('should include the original source of a middleware', async () =>
        {
            const sources = await buildSources(ENTRIES.PROCEDURE, [], { middleware: [MIDDLEWARE.REQUESTER] });

            expect(sources).toContain('../../../requesterMiddleware.ts');
        });

        it('should accept a middleware with an extension', async () =>
        {
            const code = await buildClient(ENTRIES.PROCEDURE, { middleware: [MIDDLEWARE.REQUESTER_WITH_EXTENSION] });

            expect(code).toContain(CODE.MIDDLEWARE);
        });

        it('should share modules between the middleware and the app', async () =>
        {
            const code = await buildClient(ENTRIES.SHARED_MODULE, { middleware: [MIDDLEWARE.REQUESTER] });

            expect(code).toContain(CODE.MIDDLEWARE);
            expect(code.split(CODE.SESSION)).toHaveLength(2);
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

    describe('.transform(code, id)', () =>
    {
        it('should start the client when the build starts from a script', async () =>
        {
            const code = await buildClient(ENTRIES.PROCEDURE);

            expect(code).toContain(CODE.CLIENT_START);
        });

        it('should not start the client from a script in the dev server', async () =>
        {
            const server = await startServer();

            try
            {
                const result = await server.transformRequest(`/${ENTRIES.PROCEDURE}`);

                expect(result?.code).toContain('greet()');
                expect(result?.code).not.toContain(CODE.CLIENT_IMPORT);
            }
            finally
            {
                await server.close();
            }
        });

        it('should keep the sourcemaps intact', async () =>
        {
            const warnings: string[] = [];

            const sources = await buildSources(ENTRIES.PROCEDURE, warnings);

            expect(sources).toContain(`../../${ENTRIES.PROCEDURE}`);
            expect(warnings).toEqual([]);
        });
    });

    describe('.transformIndexHtml()', () =>
    {
        it('should start the client before the scripts of a page', async () =>
        {
            const code = await buildClient(PAGES.GREET);

            const startPosition = code.indexOf(CODE.CLIENT_START);
            const callPosition = code.indexOf(CODE.REMOTE_CALL);

            expect(startPosition).toBeGreaterThan(-1);
            expect(callPosition).toBeGreaterThan(startPosition);
        });

        it('should load the client again after a script has changed', async () =>
        {
            const server = await startServer();

            try
            {
                await openPage(server, PAGES.GREET);
                await server.transformRequest(CODE.CLIENT_IMPORT);
                server.moduleGraph.invalidateAll();

                const code = await openPage(server, PAGES.GREET);

                expect(code).toContain(CODE.CLIENT_IMPORT);
            }
            finally
            {
                await server.close();
            }
        });

        it('should load the client in every page', async () =>
        {
            const server = await startServer();

            try
            {
                await openPage(server, PAGES.GREET);
                await server.transformRequest(CODE.CLIENT_IMPORT);

                const code = await openPage(server, PAGES.CONVERT);

                expect(code).toContain(CODE.CLIENT_IMPORT);
            }
            finally
            {
                await server.close();
            }
        });
    });
});
