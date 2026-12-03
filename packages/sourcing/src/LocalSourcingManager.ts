
import { LocalFileManager } from './files';
import { LocalImportManager } from './modules';

import SourcingManager from './SourcingManager';

export default class LocalSourcingManager extends SourcingManager
{
    constructor(path: string)
    {
        const fileManager = new LocalFileManager(path);
        const importManager = new LocalImportManager(fileManager);

        super(fileManager, importManager);
    }

    fork(path: string): LocalSourcingManager
    {
        const absolutePath = this.fileManager.getAbsolutePath(path);

        return new LocalSourcingManager(absolutePath);
    }
}
