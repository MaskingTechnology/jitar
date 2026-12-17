
import type { File, FileSystem } from '@jitar/sourcing';

const SEPARATOR = '/';
const CURRENT_DIRECTORY = '.';
const PARENT_DIRECTORY = '..';

// In-memory file system for the real FileManager. It uses plain string
// handling with '/' as separator (no node:path), so it behaves the same on
// every platform. The files are stored by their absolute path in the root.
export default class TestFileSystem implements FileSystem
{
    readonly #files: Map<string, File>;

    constructor(root: string, files: File[])
    {
        this.#files = new Map(files.map(file => [this.resolve(this.join(root, file.path)), file]));
    }

    async exists(path: string): Promise<boolean>
    {
        return this.#files.has(path);
    }

    async glob(): Promise<string[]>
    {
        return [];
    }

    matchesGlob(path: string, pattern: string): boolean
    {
        return false;
    }

    isAbsolute(path: string): boolean
    {
        return path.startsWith(SEPARATOR);
    }

    isDirectory(): boolean
    {
        return false;
    }

    join(...paths: string[]): string
    {
        return paths.filter(path => path !== '').join(SEPARATOR);
    }

    async read(path: string): Promise<Buffer>
    {
        const file = this.#files.get(path);

        return Buffer.from(file?.content ?? '');
    }

    // Removes the '.' and empty segments, and applies the '..' segments.
    resolve(path: string): string
    {
        const segments: string[] = [];

        for (const segment of path.split(SEPARATOR))
        {
            if (segment === '' || segment === CURRENT_DIRECTORY)
            {
                continue;
            }

            if (segment === PARENT_DIRECTORY)
            {
                segments.pop();

                continue;
            }

            segments.push(segment);
        }

        return SEPARATOR + segments.join(SEPARATOR);
    }

    // Only supports paths inside the root; any other path is reported
    // as escaping the root, which makes the FileManager reject it.
    relative(from: string, to: string): string
    {
        if (to === from)
        {
            return '';
        }

        const prefix = from + SEPARATOR;

        return to.startsWith(prefix) ? to.slice(prefix.length) : PARENT_DIRECTORY;
    }

    toPosixPath(path: string): string
    {
        return path.replaceAll('\\', SEPARATOR);
    }

    async mimeType(path: string): Promise<string | undefined>
    {
        return this.#files.get(path)?.type;
    }

    async write(): Promise<void>
    {
        throw new Error('Writing is not supported by the test file system');
    }
}
