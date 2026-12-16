
import type { JitarConfig } from '../../src';

import { JITAR_URL } from './values.fixture';

const validConfig: JitarConfig = { projectRoot: '../../', sourceRoot: '../', jitarUrl: JITAR_URL };

// The types prevent missing options, but JavaScript configurations aren't checked

export const PLUGIN_CONFIGS =
{
    VALID: validConfig,
    NO_PROJECT_ROOT: { ...validConfig, projectRoot: undefined } as unknown as JitarConfig,
    NO_SOURCE_ROOT: { ...validConfig, sourceRoot: undefined } as unknown as JitarConfig,
    NO_JITAR_URL: { ...validConfig, jitarUrl: undefined } as unknown as JitarConfig
};
