
import FileManager from './FileManager';
import RemoteFileSystem from './RemoteFileSystem';

export default class RemoteFileManager extends FileManager
{
    constructor(url: string, root?: string)
    {
        super(new RemoteFileSystem(), url, root);
    }
}
