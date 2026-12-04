
import type { File } from '@jitar/sourcing';

export default class TestFileManager
{
    readonly #files: File[];

    constructor(files: File[])
    {
        this.#files = files;
    }

    getAbsolutePath(path: string): string
    {
        return path;
    }

    exists(path: string): Promise<boolean>
    {
        const file = this.#find(path);

        return Promise.resolve(file !== undefined);
    }

    read(path: string): Promise<File>
    {
        const file = this.#find(path);

        return Promise.resolve(file as File);
    }

    #find(path: string): File | undefined
    {
        return this.#files.find(file => file.path === path);
    }
}
