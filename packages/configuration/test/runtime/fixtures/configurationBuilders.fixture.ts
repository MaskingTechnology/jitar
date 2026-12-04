
import { Validator } from '@jitar/validation';

import { RuntimeConfigurationBuilder } from '../../../src/runtime';
import { ConfigurationReader } from '../../../src/utils';

import TestFileManager from '../../fixtures/TestFileManager';

import { FILES } from './files.fixture';

const fileManager = new TestFileManager(Object.values(FILES));
const reader = new ConfigurationReader(fileManager);
const validator = new Validator();

export const configurationBuilder = new RuntimeConfigurationBuilder(reader, validator);
