
import { describe, expect, it } from 'vitest';

import States from '../../src/common/definitions/States';

import { REPORTED_STATE_MANAGERS } from './fixtures';

describe('common/ReportedStateManager', () =>
{
    describe('.report(state)', () =>
    {
        it('should set the reported state', () =>
        {
            const reportingManager = REPORTED_STATE_MANAGERS.REPORTING;

            reportingManager.report(States.UNAVAILABLE);

            expect(reportingManager.state).toBe(States.UNAVAILABLE);
        });
    });

    describe('.update()', () =>
    {
        it('should keep the reported state when reported recently', () =>
        {
            const state = REPORTED_STATE_MANAGERS.RECENT.update();

            expect(state).toBe(States.AVAILABLE);
        });

        it('should be unavailable when the unavailable threshold is passed', () =>
        {
            const state = REPORTED_STATE_MANAGERS.UNAVAILABLE.update();

            expect(state).toBe(States.UNAVAILABLE);
        });

        it('should be stopped when the stopped threshold is passed', () =>
        {
            const state = REPORTED_STATE_MANAGERS.STOPPED.update();

            expect(state).toBe(States.STOPPED);
        });
    });
});
