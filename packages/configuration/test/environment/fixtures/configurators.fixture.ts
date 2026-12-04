
import { EnvironmentConfigurator } from '../../../src/environment';

import TestFileManager from '../../fixtures/TestFileManager';

// Contains no files, so no environment file exists
const fileManager = new TestFileManager([]);

export const configurator = new EnvironmentConfigurator(fileManager);
