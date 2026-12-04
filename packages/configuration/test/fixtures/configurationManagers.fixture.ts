
import ConfigurationManager from '../../src/ConfigurationManager';

import TestFileManager from './TestFileManager';

import { FILES } from './files.fixture';

const fileManager = new TestFileManager(Object.values(FILES));

export const configurationManager = new ConfigurationManager(fileManager);
