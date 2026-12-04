
import { LocalFileManager } from '@jitar/sourcing';

import ConfigurationManager from './ConfigurationManager';

const DEFAULT_ROOT_PATH = './';

export default class LocalConfigurationManager extends ConfigurationManager
{
    constructor(rootPath: string = DEFAULT_ROOT_PATH)
    {
        const fileManager = new LocalFileManager(rootPath);
        
        super(fileManager);
    }
}
