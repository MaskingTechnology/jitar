
interface FileSystem
{
    exists(path: string): Promise<boolean>;

    glob(rootPath: string, pattern: string): Promise<string[]>;

    matchesGlob(path: string, pattern: string): boolean;

    isAbsolute(path: string): boolean;

    isDirectory(path: string): boolean;

    join(...paths: string[]): string;

    read(path: string): Promise<Buffer>;

    resolve(path: string): string;

    relative(from: string, to: string): string;

    toPosixPath(path: string): string;

    mimeType(path: string): Promise<string | undefined>;

    write(path: string, content: string): Promise<void>;
}

export default FileSystem;
