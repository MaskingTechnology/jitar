
import path from 'node:path';

import { LocalConfigurationManager, BuildHelper } from 'jitar';
import { normalizePath, type PluginOption, type ResolvedConfig } from 'vite';

import SourceInsideViteRoot from './errors/SourceInsideViteRoot.js';
import UnknownSourceModule from './errors/UnknownSourceModule.js';

const JITAR_SOURCE_ID = 'jitar';
const JITAR_CLIENT_ID = 'jitar/client';
const JITAR_BUNDLE_ID = 'jitar-bundle';
const JITAR_BUNDLE_RESOLVE_ID = `\0${JITAR_BUNDLE_ID}`;
const JITAR_BUNDLE_IMPORT = `import '${JITAR_BUNDLE_ID}';`;

const APP_SEGMENT_ID = 'segment:';
const APP_SEGMENT_RESOLVE_ID = `\0${APP_SEGMENT_ID}`;

const PACKAGES_PATH = '/node_modules/';
const SCRIPT_EXTENSION_PATTERN = /\.([cm]?)[jt]sx?$/;

type PluginConfig = {
    projectRoot: string;
    sourceRoot: string;
    configurationFile?: string;
    environmentFile?: string;
    jitarUrl: string;
    segments?: string[];
    middleware?: string[];
};

type PluginPaths = {
    vite: {
        input?: string;
        output?: string;
        assetOutput?: string;
    };
    project: {
        root?: string;
        source?: string;
    };
    jitar: {
        input?: string;
        output?: string;
    };
};

export type { PluginConfig as JitarConfig };

export default function viteJitar(pluginConfig: PluginConfig): PluginOption
{
    const jitarUrl = pluginConfig.jitarUrl;
    const segments = pluginConfig.segments ?? [];
    const middlewares = pluginConfig.middleware ?? [];

    const paths: PluginPaths =
    {
        vite: { input: undefined, output: undefined, assetOutput: undefined },
        project: { root: undefined, source: undefined },
        jitar: { input: undefined, output: undefined }
    };

    let buildHelper: BuildHelper;
    let isBuild = false;

    return {

        name: 'jitar-plugin-vite',
        enforce: 'pre',

        config()
        {
            return {
                build: { target: 'esnext' },
                server: { proxy: { '/rpc': jitarUrl } }
            };
        },

        configResolved(resolvedConfig: ResolvedConfig)
        {
            isBuild = resolvedConfig.command === 'build';

            paths.vite.input = normalizePath(path.join(resolvedConfig.root));
            paths.vite.output = normalizePath(path.join(paths.vite.input, resolvedConfig.build.outDir));
            paths.vite.assetOutput = normalizePath(path.join(paths.vite.output, resolvedConfig.build.assetsDir));

            paths.project.root = normalizePath(path.join(paths.vite.input, pluginConfig.projectRoot));
            paths.project.source = normalizePath(path.join(paths.vite.input, pluginConfig.sourceRoot));

            // Files inside the Vite root are passed through as client code,
            // so server code in there would end up in the client.

            if (containsFolder(paths.vite.input, paths.project.source))
            {
                throw new SourceInsideViteRoot(paths.project.source, paths.vite.input);
            }
        },

        async buildStart()
        {
            const configurationManager = new LocalConfigurationManager(paths.project.root);

            await configurationManager.configureEnvironment(pluginConfig.environmentFile);

            const configuration = await configurationManager.getRuntimeConfiguration(pluginConfig.configurationFile);
            paths.jitar.input = normalizePath(path.join(paths.project.root!, configuration.source));
            paths.jitar.output = normalizePath(path.join(paths.project.root!, configuration.target));

            buildHelper = new BuildHelper(configuration);
            await buildHelper.readApplication();
        },

        resolveId(id)
        {
            if (id === JITAR_BUNDLE_ID)
            {
                return JITAR_BUNDLE_RESOLVE_ID;
            }

            if (id === JITAR_SOURCE_ID)
            {
                return JITAR_BUNDLE_RESOLVE_ID;
            }

            if (id.startsWith(APP_SEGMENT_ID))
            {
                return `\0${id}`;
            }

            return null;
        },

        load(id)
        {
            if (id === JITAR_BUNDLE_RESOLVE_ID)
            {
                return createJitarBundle(segments, middlewares, paths.vite.output!);
            }

            if (id.startsWith(APP_SEGMENT_RESOLVE_ID))
            {
                const segmentName = id.substring(APP_SEGMENT_RESOLVE_ID.length);

                const code = buildHelper
                    .generateSegmentCode(segmentName)
                    .replaceAll("from './", `from '${paths.project.source!}/`)
                    .replaceAll(`.${segmentName}.js`, '.js');

                return code;
            }

            if (isApplicationScript(id, paths) === false)
            {
                return null;
            }

            const sourceFilename = path.posix.relative(paths.project.source!, id);
            const moduleFilename = sourceFilename.replace(SCRIPT_EXTENSION_PATTERN, '.$1js');

            if (buildHelper.includesModule(moduleFilename))
            {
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

        transform(code, id)
        {
            // A build can start from a script instead of an HTML page. The dev
            // server doesn't know its entries, so it only supports pages.

            const isScriptEntry = isBuild
                               && SCRIPT_EXTENSION_PATTERN.test(id)
                               && isInsideFolder(id, paths.project.source!)
                               && this.getModuleInfo(id)?.isEntry === true;

            if (isScriptEntry === false)
            {
                return null;
            }

            // Adding the import to the first line keeps the line numbers intact,
            // so the existing sourcemap stays usable.

            return { code: `${JITAR_BUNDLE_IMPORT} ${code}`, map: null };
        },

        transformIndexHtml:
        {
            order: 'pre',

            handler()
            {
                // Must run before the scripts of the page, because
                // these can call remote procedures immediately.

                return [{
                    tag: 'script',
                    attrs: { type: 'module' },
                    children: JITAR_BUNDLE_IMPORT,
                    injectTo: 'head-prepend'
                }];
            }
        }

    } as PluginOption;
}

function isInsideFolder(filename: string, folder: string): boolean
{
    const prefix = folder.endsWith('/') ? folder : `${folder}/`;

    return filename.startsWith(prefix);
}

function containsFolder(parent: string, folder: string): boolean
{
    return isInsideFolder(`${folder}/`, parent);
}

function isApplicationScript(id: string, paths: PluginPaths): boolean
{
    return SCRIPT_EXTENSION_PATTERN.test(id)
        && isInsideFolder(id, paths.project.source!)
        && isInsideFolder(id, paths.vite.input!) === false
        && id.includes(PACKAGES_PATH) === false;
}

function assureExtension(filename: string)
{
    if (filename.endsWith('.js'))
    {
        return filename;
    }

    return `${filename}.js`;
}

function createJitarBundle(segments: string[], middlewares: string[], targetPath: string)
{
    const middlewareFiles = middlewares.map(name => normalizePath(assureExtension(path.join(targetPath, name))));

    const jitarImport = `import { ClientBuilder, HttpRemoteBuilder } from "${JITAR_CLIENT_ID}";`;
    const segmentImports = segments.map((name, index) => `import { default as $S${index} } from "segment:${name}";`).join('');
    const middlewareImports = middlewareFiles.map((filename, index) => `import { default as $M${index} } from "${filename}";`).join('');
    const imports = [jitarImport, segmentImports, middlewareImports].join('\n');

    const remoteUrl = 'const remoteUrl = document.location.origin;';
    const segmentItems = segments.map((_, index) => `$S${index}`).join(', ');
    const segmentArray = `const segments = [${segmentItems}];`;
    const middlewareItems = middlewares.map((_, index) => `$M${index}`).join(', ');
    const middlewareArray = `const middleware = [${middlewareItems}];`;
    const declarations = [remoteUrl, segmentArray, middlewareArray].join('\n');

    const remoteBuilder = 'const remoteBuilder = new HttpRemoteBuilder();';
    const clientBuilder = 'const clientBuilder = new ClientBuilder(remoteBuilder);';
    const build = 'const client = clientBuilder.build({remoteUrl, segments, middleware});';
    const start = 'client.start();';
    const client = [remoteBuilder, clientBuilder, build, start].join('\n');

    const exports = `export * from "${JITAR_CLIENT_ID}";`;

    return [imports, declarations, client, exports].join('\n');
}
