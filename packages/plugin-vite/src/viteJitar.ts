
import path from 'node:path';

import { type HtmlTagDescriptor, normalizePath, type Plugin, type ResolvedConfig, type Rollup, type UserConfig } from 'vite';

import { BuildHelper, LocalConfigurationManager } from 'jitar';

import BundleGenerator from './BundleGenerator.js';
import ModuleIds from './definitions/ModuleIds.js';
import MissingOption from './errors/MissingOption.js';
import SourceInsideViteRoot from './errors/SourceInsideViteRoot.js';
import UnknownSourceModule from './errors/UnknownSourceModule.js';
import PathHelper from './utils/PathHelper.js';

import type PluginConfig from './types/PluginConfig.js';
import type PluginPaths from './types/PluginPaths.js';

const BUNDLE_IMPORT = `import '${ModuleIds.BUNDLE}';`;
const DEFAULT_BUILD_TARGET = 'esnext';
const RPC_PATH = '/rpc';
const REQUIRED_OPTIONS = ['projectRoot', 'sourceRoot', 'jitarUrl'] as const;

const pathHelper = new PathHelper();

export default function viteJitar(pluginConfig: PluginConfig): Plugin
{
    assertRequiredOptions(pluginConfig);

    const jitarUrl = pluginConfig.jitarUrl;
    const segments = pluginConfig.segments ?? [];
    const middlewares = pluginConfig.middleware ?? [];

    let paths: PluginPaths;
    let buildHelper: BuildHelper;
    let isBuild = false;

    return {

        name: 'jitar-plugin-vite',
        enforce: 'pre',

        config(userConfig: UserConfig): UserConfig
        {
            // Vite merges the result over the user configuration,
            // so only the missing values are returned.

            const hasTarget = userConfig.build?.target !== undefined;
            const hasProxy = userConfig.server?.proxy?.[RPC_PATH] !== undefined;

            return {
                build: hasTarget ? {} : { target: DEFAULT_BUILD_TARGET },
                server: hasProxy ? {} : { proxy: { [RPC_PATH]: jitarUrl } }
            };
        },

        configResolved(resolvedConfig: ResolvedConfig): void
        {
            isBuild = resolvedConfig.command === 'build';

            const input = normalizePath(path.resolve(resolvedConfig.root));
            const root = normalizePath(path.resolve(input, pluginConfig.projectRoot));
            const source = normalizePath(path.resolve(input, pluginConfig.sourceRoot));

            // Files inside the Vite root are passed through as client code,
            // so server code in there would end up in the client.

            if (pathHelper.containsFolder(input, source))
            {
                throw new SourceInsideViteRoot(source, input);
            }

            paths = { vite: { input }, project: { root, source } };
        },

        async buildStart(): Promise<void>
        {
            const configurationManager = new LocalConfigurationManager(paths.project.root);

            await configurationManager.configureEnvironment(pluginConfig.environmentFile);

            const configuration = await configurationManager.getRuntimeConfiguration(pluginConfig.configurationFile);

            buildHelper = new BuildHelper(configuration);
            await buildHelper.readApplication();
        },

        async resolveId(id, importer): Promise<Rollup.ResolveIdResult>
        {
            if (id === ModuleIds.BUNDLE || id === ModuleIds.JITAR)
            {
                return ModuleIds.RESOLVED_BUNDLE;
            }

            if (id.startsWith(ModuleIds.SEGMENT_PREFIX))
            {
                return `\0${id}`;
            }

            if (importer?.startsWith(ModuleIds.RESOLVED_SEGMENT_PREFIX) && pathHelper.isRelative(id))
            {
                // Segments are virtual, so their imports are relative to the source folder

                return this.resolve(path.posix.join(paths.project.source, id), importer);
            }

            return null;
        },

        load(id): Rollup.LoadResult
        {
            if (id === ModuleIds.RESOLVED_BUNDLE)
            {
                // The compiled files are a separate copy, which wouldn't share its state with the app

                const middlewareFiles = middlewares.map(name => path.posix.join(paths.project.source, name));
                const generator = new BundleGenerator(segments, middlewareFiles);

                return generator.generate();
            }

            if (id.startsWith(ModuleIds.RESOLVED_SEGMENT_PREFIX))
            {
                const segmentName = id.substring(ModuleIds.RESOLVED_SEGMENT_PREFIX.length);

                return buildHelper.generateSegmentCode(segmentName);
            }

            if (isApplicationScript(id, paths) === false)
            {
                return null;
            }

            const sourceFilename = path.posix.relative(paths.project.source, id);
            const moduleFilename = pathHelper.toCompiledFilename(sourceFilename);

            if (buildHelper.includesModule(moduleFilename))
            {
                // Without generated code, Vite loads the original source

                return buildHelper.generateModuleCode(moduleFilename, segments);
            }

            // The original source can contain server code, so it may only
            // reach the client when the module is explicitly ignored.

            if (buildHelper.ignoresModule(moduleFilename) === false)
            {
                throw new UnknownSourceModule(sourceFilename);
            }

            return null;
        },

        transform(code, id): Rollup.TransformResult
        {
            // A build can start from a script instead of an HTML page. The dev
            // server doesn't know its entries, so it only supports pages.

            const isScriptEntry = isBuild
                               && pathHelper.isScript(id)
                               && pathHelper.isInsideFolder(id, paths.project.source)
                               && this.getModuleInfo(id)?.isEntry === true;

            if (isScriptEntry === false)
            {
                return null;
            }

            // Adding the import to the first line keeps the line numbers intact,
            // so the existing sourcemap stays usable.

            return { code: `${BUNDLE_IMPORT} ${code}`, map: null };
        },

        transformIndexHtml:
        {
            order: 'pre',

            handler(): HtmlTagDescriptor[]
            {
                // Must run before the scripts of the page, because
                // these can call remote procedures immediately.

                return [{
                    tag: 'script',
                    attrs: { type: 'module' },
                    children: BUNDLE_IMPORT,
                    injectTo: 'head-prepend'
                }];
            }
        }

    };
}

function assertRequiredOptions(pluginConfig: PluginConfig): void
{
    // JavaScript configurations aren't checked by the compiler

    const missingOption = REQUIRED_OPTIONS.find(name => pluginConfig[name] === undefined);

    if (missingOption !== undefined)
    {
        throw new MissingOption(missingOption);
    }
}

function isApplicationScript(id: string, paths: PluginPaths): boolean
{
    return pathHelper.isScript(id)
        && pathHelper.isInsideFolder(id, paths.project.source)
        && pathHelper.isInsideFolder(id, paths.vite.input) === false
        && pathHelper.isPackageFile(id) === false;
}
