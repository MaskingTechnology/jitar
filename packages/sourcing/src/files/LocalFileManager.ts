
import FileManager from './FileManager';
import LocalFileSystem from './LocalFileSystem';

export default class LocalFileManager extends FileManager
{
    constructor(path: string, root?: string)
    {
        super(new LocalFileSystem(), path, root);
    }
}
