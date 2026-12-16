
import ModuleIds from './definitions/ModuleIds.js';

export default class BundleGenerator
{
    readonly #segments: string[];
    readonly #middlewareFiles: string[];

    constructor(segments: string[], middlewareFiles: string[])
    {
        this.#segments = segments;
        this.#middlewareFiles = middlewareFiles;
    }

    generate(): string
    {
        const jitarImport = `import { ClientBuilder, HttpRemoteBuilder } from "${ModuleIds.CLIENT}";`;
        const segmentImports = this.#segments.map((name, index) => `import { default as $S${index} } from "${ModuleIds.SEGMENT_PREFIX}${name}";`).join('');
        const middlewareImports = this.#middlewareFiles.map((filename, index) => `import { default as $M${index} } from "${filename}";`).join('');
        const imports = [jitarImport, segmentImports, middlewareImports].join('\n');

        const remoteUrl = 'const remoteUrl = document.location.origin;';
        const segmentItems = this.#segments.map((_, index) => `$S${index}`).join(', ');
        const segmentArray = `const segments = [${segmentItems}];`;
        const middlewareItems = this.#middlewareFiles.map((_, index) => `$M${index}`).join(', ');
        const middlewareArray = `const middleware = [${middlewareItems}];`;
        const declarations = [remoteUrl, segmentArray, middlewareArray].join('\n');

        const remoteBuilder = 'const remoteBuilder = new HttpRemoteBuilder();';
        const clientBuilder = 'const clientBuilder = new ClientBuilder(remoteBuilder);';
        const build = 'const client = clientBuilder.build({remoteUrl, segments, middleware});';
        const start = 'client.start();';
        const client = [remoteBuilder, clientBuilder, build, start].join('\n');

        const exports = `export * from "${ModuleIds.CLIENT}";`;

        return [imports, declarations, client, exports].join('\n');
    }
}
