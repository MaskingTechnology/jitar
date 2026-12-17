
import fs, { promises as fsp } from 'node:fs';
import nodePath from 'node:path';
import { Glob, glob, Ignore } from 'glob';
import mime from 'mime-types';

import type FileSystem from './interfaces/FileSystem';

export default class LocalFileSystem implements FileSystem
{
    async exists(path: string): Promise<boolean>
    {
        try
        {
            await fsp.stat(path);

            return true;
        }
        catch
        {
            return false;
        }
    }

    isAbsolute(path: string): boolean
    {
        return nodePath.isAbsolute(path);
    }

    // This method is synchronous because it's used in the
    // LocationRewriter. This class uses a replacer function
    // in a replaceAll method that only accepts synchronous functions.

    // This is a limitation of the current implementation and must be
    // addressed in the future.
    isDirectory(path: string): boolean
    {
        try
        {
            const stats = fs.statSync(path);

            return stats.isDirectory();
        }
        catch
        {
            // We might reference a path that doesn't exist
            // because it's a file without an extension and that
            // is not a reason to throw an error.

            return false;
        }
    }

    glob(rootPath: string, pattern: string): Promise<string[]>
    {
        // The root path is passed as working directory, so its characters
        // are never interpreted as glob characters.
        return glob(pattern, { cwd: rootPath, absolute: true, nodir: true });
    }

    matchesGlob(path: string, pattern: string): boolean
    {
        // This is the matcher glob uses for its own ignore patterns,
        // so a pattern matches the same files here as in the glob method.
        const options = new Glob(pattern, {});
        const matcher = new Ignore([pattern], options);

        return matcher.ignored(options.scurry.cwd.resolve(path));
    }

    join(...paths: string[]): string
    {
        return nodePath.join(...paths);
    }

    read(path: string): Promise<Buffer>
    {
        return fsp.readFile(path);
    }

    resolve(path: string): string
    {
        return nodePath.resolve(path);
    }

    relative(from: string, to: string): string
    {
        return nodePath.relative(from, to);
    }

    toPosixPath(path: string): string
    {
        return path.replaceAll(nodePath.win32.sep, nodePath.posix.sep);
    }

    async mimeType(path: string): Promise<string | undefined>
    {
        const mimeType = mime.lookup(path);

        if (mimeType === false)
        {
            return undefined;
        }

        return mimeType;
    }

    async write(path: string, content: string): Promise<void>
    {
        const directory = nodePath.dirname(path);

        await fsp.mkdir(directory, { recursive: true });

        return fsp.writeFile(path, content);
    }
}
