
import ImportManager from './ImportManager';
import RemoteModuleResolver from './RemoteModuleResolver';

export default class RemoteImportManager extends ImportManager
{
    constructor(url: string)
    {
        super(new RemoteModuleResolver(url));
    }
}
