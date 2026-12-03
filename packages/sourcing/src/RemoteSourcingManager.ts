
import { RemoteFileManager } from './files';
import { RemoteImportManager } from './modules';

import SourcingManager from './SourcingManager';

export default class RemoteSourcingManager extends SourcingManager
{
    constructor(url: string)
    {
        const fileManager = new RemoteFileManager(url);
        const importManager = new RemoteImportManager(url);

        super(fileManager, importManager);
    }

    fork(path: string): RemoteSourcingManager
    {
        const absolutePath = this.fileManager.getAbsolutePath(path);

        return new RemoteSourcingManager(absolutePath);
    }
}
