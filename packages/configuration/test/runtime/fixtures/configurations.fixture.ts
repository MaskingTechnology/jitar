
import type { RuntimeConfiguration } from '../../../src/runtime';

import { PATHS } from '../../fixtures/paths.fixture';

import { FILENAMES } from './filenames.fixture';

const root = PATHS.ROOT;

// Only the source differs from the default values
const defaultInput = { source: './default-source' };

const defaultOutput: RuntimeConfiguration =
{
    source: './default-source',
    target: './dist',
    segments: './segments',
    resources: './resources',
    build: { ignore: [] },
    meta: { root, configFile: FILENAMES.DEFAULT }
};

const customInput =
{
    source: './source',
    target: './target',
    segments: './segment',
    resources: './resource',
    build: { ignore: ['app/**/*'] }
};

const customOutput: RuntimeConfiguration =
{
    ...customInput,
    meta: { root, configFile: FILENAMES.CUSTOM }
};

// Has a build group without ignore list
const emptyBuildInput = { build: {} };

const emptyBuildOutput: RuntimeConfiguration =
{
    source: './src',
    target: './dist',
    segments: './segments',
    resources: './resources',
    build: { ignore: [] },
    meta: { root, configFile: FILENAMES.EMPTY_BUILD }
};

const missingOutput: RuntimeConfiguration =
{
    source: './src',
    target: './dist',
    segments: './segments',
    resources: './resources',
    build: { ignore: [] },
    meta: { root, configFile: FILENAMES.DEFAULT }
};

// Has an unknown field and a field with the wrong type
const invalidInput = { unknown: true, source: 42 };

export const CONFIGURATIONS =
{
    INPUT:
    {
        DEFAULT: defaultInput,
        CUSTOM: customInput,
        EMPTY_BUILD: emptyBuildInput,
        INVALID: invalidInput
    },
    OUTPUT:
    {
        DEFAULT: defaultOutput,
        CUSTOM: customOutput,
        EMPTY_BUILD: emptyBuildOutput,
        MISSING: missingOutput
    }
};
