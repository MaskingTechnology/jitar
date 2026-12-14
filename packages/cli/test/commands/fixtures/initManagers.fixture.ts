
import { InitManager } from '@jitar/init';

// Records the last project it should create, without copying a template
export class MemoryInitManager extends InitManager
{
    #projectName?: string;
    #templateName?: string;
    #rootPath?: string;

    get projectName() { return this.#projectName; }

    get templateName() { return this.#templateName; }

    get rootPath() { return this.#rootPath; }

    async init(projectName: string, templateName: string, rootPath?: string): Promise<void>
    {
        this.#projectName = projectName;
        this.#templateName = templateName;
        this.#rootPath = rootPath;
    }
}

export const initManager = new MemoryInitManager();
