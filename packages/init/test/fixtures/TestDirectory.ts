
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';

const PREFIX = 'jitar-init-';

// A temporary directory to create projects in
export class TestDirectory
{
    readonly #originalPath = process.cwd();

    #path = '';

    get path() { return this.#path; }

    create(): void
    {
        this.#path = mkdtempSync(path.join(tmpdir(), PREFIX));
    }

    enter(): void
    {
        process.chdir(this.#path);
    }

    remove(): void
    {
        process.chdir(this.#originalPath);

        rmSync(this.#path, { recursive: true });
    }

    addFolder(name: string): void
    {
        mkdirSync(path.join(this.#path, name));
    }

    addFile(filename: string, content: string): void
    {
        writeFileSync(path.join(this.#path, filename), content);
    }

    list(name: string): string[]
    {
        return readdirSync(path.join(this.#path, name));
    }

    has(filename: string): boolean
    {
        return existsSync(path.join(this.#path, filename));
    }

    read(filename: string): string
    {
        return readFileSync(path.join(this.#path, filename), 'utf-8');
    }
}

export const testDirectory = new TestDirectory();
