
import type { LocalFileManager } from '../files';

import ImportManager from './ImportManager';
import LocalModuleResolver from './LocalModuleResolver';

export default class LocalImportManager extends ImportManager
{
    constructor(fileManager: LocalFileManager)
    {
        super(new LocalModuleResolver(fileManager));
    }
}
