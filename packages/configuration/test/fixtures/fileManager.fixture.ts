
import { File } from '@jitar/sourcing';

export default class TestFileManager
{
    readonly #files: Record<string, File>;

    constructor(files: Record<string, File>)
    {
        this.#files = files;
    }

    getAbsolutePath(path: string): string
    {
        return path;
    }

    exists(path: string): Promise<boolean>
    {
        for (const key in this.#files)
        {
            const value = this.#files[key];

            if (value.path === path)
            {
                return Promise.resolve(true);
            }
        }

        return Promise.resolve(false);
    }

    read(path: string): Promise<File>
    {
        let file: File | undefined;

        for (const key in this.#files)
        {
            const value = this.#files[key];

            if (value.path === path)
            {
                file = value;

                break;
            }
        }

        return Promise.resolve(file as File);
    }
}
