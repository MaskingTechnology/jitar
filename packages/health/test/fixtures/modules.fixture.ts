
import type { Module } from '@jitar/sourcing';

import { HEALTH_CHECKS } from './healthChecks.fixture';

export const FILENAMES =
{
    GOOD: './good.js',
    BAD: './bad.js',
    INVALID: './invalid.js',
    NO_DEFAULT: './noDefault.js',
    MISSING: './missing.js'
};

export const MODULES: Record<string, Module> =
{
    [FILENAMES.GOOD]: { default: HEALTH_CHECKS.GOOD },
    [FILENAMES.BAD]: { default: HEALTH_CHECKS.BAD },
    [FILENAMES.INVALID]: { default: HEALTH_CHECKS.INVALID },
    [FILENAMES.NO_DEFAULT]: { healthCheck: HEALTH_CHECKS.GOOD } // Named export instead of default export
};
