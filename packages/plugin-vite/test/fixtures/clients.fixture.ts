
import { readFile } from 'node:fs/promises';
import nodePath from 'node:path';
import { fileURLToPath } from 'node:url';

import { build, createServer, normalizePath, type ResolvedConfig, resolveConfig, type Rollup, type UserConfig, type ViteDevServer } from 'vite';

import jitar, { type JitarConfig } from '../../src';

import { JITAR_URL } from './values.fixture';

// The plugin uses POSIX paths, also on Windows
export const APPLICATION_ROOT = normalizePath(fileURLToPath(new URL('./application', import.meta.url)));

// The dev server serves files outside its root with an '/@fs/' prefix (with a drive letter on Windows)
export const APPLICATION_FS_URL = nodePath.posix.join('/@fs', APPLICATION_ROOT);
const VITE_ROOT = nodePath.join(APPLICATION_ROOT, 'src/app');

type Options = Partial<JitarConfig> & { viteRoot?: string; };
type Chunk = Rollup.OutputChunk;

// Builds the client for real, because what ends up in the bundle is what matters

export async function buildClient(entry: string, options: Options = {}): Promise<string>
{
    const chunks = await buildChunks(entry, options);

    return chunks.map(chunk => chunk.code).join('\n');
}

export async function buildSources(entry: string, warnings: string[], options: Options = {}): Promise<string[]>
{
    const chunks = await buildChunks(entry, options, warnings);

    return chunks.flatMap(chunk => chunk.map?.sources ?? []);
}

export async function resolveClientConfig(userConfig: UserConfig = {}): Promise<ResolvedConfig>
{
    return resolveConfig({ ...userConfig, configFile: false, root: VITE_ROOT, plugins: [createPlugin()] }, 'serve');
}

export async function startServer(): Promise<ViteDevServer>
{
    return createServer({
        configFile: false,
        root: VITE_ROOT,
        logLevel: 'silent',
        server: { middlewareMode: true, ws: false },
        optimizeDeps: { noDiscovery: true },
        plugins: [createPlugin()]
    });
}

// Gives the code of the scripts in the page, like a browser requests them

export async function openPage(server: ViteDevServer, page: string): Promise<string>
{
    const url = `/${page}`;
    const html = await readFile(nodePath.join(VITE_ROOT, page), 'utf-8');
    const transformedHtml = await server.transformIndexHtml(url, html);

    const matches = transformedHtml.matchAll(/<script type="module" src="([^"]+)"/g);
    const scripts = [...matches].map(match => match[1].replaceAll('&amp;', '&'));
    const results = await Promise.all(scripts.map(script => server.transformRequest(script)));

    return results.map(result => result?.code ?? '').join('\n');
}

async function buildChunks(entry: string, options: Options, warnings: string[] = []): Promise<Chunk[]>
{
    const viteRoot = nodePath.resolve(VITE_ROOT, options.viteRoot ?? '.');

    const result = await build({
        configFile: false,
        root: viteRoot,
        logLevel: 'silent',
        build: {
            write: false,
            minify: false,
            sourcemap: true,
            rollupOptions: {
                input: nodePath.join(VITE_ROOT, entry),
                onwarn: warning => { warnings.push(warning.message); }
            }
        },
        plugins: [createPlugin(options)]
    });

    const { output } = result as Rollup.RollupOutput;

    return output.filter(item => item.type === 'chunk');
}

function createPlugin(options: Options = {})
{
    return jitar({
        projectRoot: options.projectRoot ?? '../../',
        sourceRoot: options.sourceRoot ?? '../',
        configurationFile: options.configurationFile,
        environmentFile: options.environmentFile,
        jitarUrl: JITAR_URL,
        segments: options.segments,
        middleware: options.middleware
    });
}
