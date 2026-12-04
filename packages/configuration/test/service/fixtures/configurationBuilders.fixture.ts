
import { FileManager } from '@jitar/sourcing';
import { Validator } from '@jitar/validation';

import { ServiceConfigurationBuilder } from '../../../src/service';
import { ConfigurationReader } from '../../../src/utils';

import TestFileSystem from '../../fixtures/TestFileSystem';
import { PATHS } from '../../fixtures/paths.fixture';

import { FILES } from './files.fixture';

const fileSystem = new TestFileSystem(PATHS.ROOT, Object.values(FILES));
const fileManager = new FileManager(fileSystem, PATHS.ROOT);
const reader = new ConfigurationReader(fileManager);
const validator = new Validator();

export const configurationBuilder = new ServiceConfigurationBuilder(reader, validator);
