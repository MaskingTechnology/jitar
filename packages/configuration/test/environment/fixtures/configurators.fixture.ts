
import { EnvironmentConfigurator } from '../../../src/environment';

import TestFileManager from '../../fixtures/TestFileManager';

import { FILES } from './files.fixture';

const fileManager = new TestFileManager(Object.values(FILES));

export const configurator = new EnvironmentConfigurator(fileManager);
