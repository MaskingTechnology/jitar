
import nodePath from 'node:path';
import { fileURLToPath } from 'node:url';

import { build, type Rollup } from 'vite';

import jitar from '../../src';

export const APPLICATION_ROOT = fileURLToPath(new URL('./application', import.meta.url));
const VITE_ROOT = nodePath.join(APPLICATION_ROOT, 'src/app');

type Options = { viteRoot?: string; projectRoot?: string; sourceRoot?: string; };

// Builds the client for real, because what ends up in the bundle is what matters

export async function buildClient(entry: string, options: Options = {}): Promise<string>
{
    const viteRoot = nodePath.resolve(VITE_ROOT, options.viteRoot ?? '.');

    const plugin = jitar({
        projectRoot: options.projectRoot ?? '../../',
        sourceRoot: options.sourceRoot ?? '../',
        jitarUrl: 'http://localhost:3000'
    });

    const result = await build({
        configFile: false,
        root: viteRoot,
        logLevel: 'silent',
        build: { write: false, minify: false, rollupOptions: { input: nodePath.join(VITE_ROOT, entry) } },
        plugins: [plugin]
    });

    const { output } = result as Rollup.RollupOutput;

    return output.map(item => item.type === 'chunk' ? item.code : '').join('\n');
}
