
import { describe, expect, it } from 'vitest';

import { Request, RunModes, Version } from '@jitar/execution';

import { NEXT_HANDLERS, RUNNER_MIDDLEWARES, VALUES } from './fixtures';

const runnerMiddleware = RUNNER_MIDDLEWARES.GENERAL;
const nextHandler = NEXT_HANDLERS.GENERAL;

describe('RunnerMiddleware', () =>
{
    describe('.handle(request, next)', () =>
    {
        it('should run the request with the runner instead of calling the next handler', async () =>
        {
            const request = new Request('procedure', Version.DEFAULT, new Map(), new Map(), RunModes.NORMAL);

            const response = await runnerMiddleware.handle(request, nextHandler);

            expect(response.result).toBe(VALUES.RUNNER_RESULT);
        });
    });
});
