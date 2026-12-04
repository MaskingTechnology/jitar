
import ReportedStateManager from '../../../src/common/ReportedStateManager';
import States from '../../../src/common/definitions/States';

// The thresholds of zero make the degradation deterministic, without waiting or faking timers

const recentManager = new ReportedStateManager();
recentManager.report(States.AVAILABLE);

const reportingManager = new ReportedStateManager();

const unavailableManager = new ReportedStateManager(0, 60000);
unavailableManager.report(States.AVAILABLE);

const stoppedManager = new ReportedStateManager(0, 0);
stoppedManager.report(States.AVAILABLE);

export const REPORTED_STATE_MANAGERS =
{
    RECENT: recentManager,
    REPORTING: reportingManager,
    UNAVAILABLE: unavailableManager,
    STOPPED: stoppedManager
};
