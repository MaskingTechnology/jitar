
import type { HealthCheck } from '@jitar/health';
import type { Module } from '@jitar/sourcing';

import { TestMiddleware } from './middlewares.fixture';
import { SEGMENTS } from './segments.fixture';

const healthCheck: HealthCheck =
{
    name: 'test',
    timeout: undefined,
    isHealthy: async () => true
};

// The modules that can be imported through the MemorySourcingManager, by specifier.
export const MODULES: Record<string, Module> =
{
    'setUp.js': {},
    'tearDown.js': {},
    'middleware.js': { default: new TestMiddleware() },
    'health.js': { default: healthCheck },
    './general.segment.js': { default: SEGMENTS.GENERAL }
};
