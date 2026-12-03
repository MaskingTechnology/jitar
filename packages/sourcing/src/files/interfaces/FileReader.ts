
import type File from '../models/File';

interface FileReader
{
    glob(...patterns: string[]): Promise<string[]>;

    exists(path: string): Promise<boolean>;

    read(path: string): Promise<File>;
}

export default FileReader;
