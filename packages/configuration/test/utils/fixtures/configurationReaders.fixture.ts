
import { ConfigurationReader } from '../../../src/utils';

import TestFileManager from '../../fixtures/TestFileManager';

import { FILES } from './files.fixture';

const fileManager = new TestFileManager(Object.values(FILES));

export const configurationReader = new ConfigurationReader(fileManager);
