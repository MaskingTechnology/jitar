
import { FileManager } from '@jitar/sourcing';
import { Validator } from '@jitar/validation';

import { RuntimeConfigurationBuilder } from '../../../src/runtime';
import { ConfigurationReader } from '../../../src/utils';

import TestFileSystem from '../../fixtures/TestFileSystem';
import { PATHS } from '../../fixtures/paths.fixture';

import { FILES } from './files.fixture';

const fileSystem = new TestFileSystem(PATHS.ROOT, Object.values(FILES));
const fileManager = new FileManager(fileSystem, PATHS.ROOT);
const reader = new ConfigurationReader(fileManager);
const validator = new Validator();

export const configurationBuilder = new RuntimeConfigurationBuilder(reader, validator);

// Has no files at all, so also the default configuration file is missing
const emptyFileSystem = new TestFileSystem(PATHS.ROOT, []);
const emptyFileManager = new FileManager(emptyFileSystem, PATHS.ROOT);
const emptyReader = new ConfigurationReader(emptyFileManager);

export const emptyConfigurationBuilder = new RuntimeConfigurationBuilder(emptyReader, validator);
