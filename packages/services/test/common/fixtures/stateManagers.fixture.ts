
import StateManager from '../../../src/common/StateManager';

const stoppedManager = new StateManager();

const startingManager = new StateManager();

const failingStartManager = new StateManager();

const startedManager = new StateManager();
startedManager.setAvailable();

const stoppingManager = new StateManager();
stoppingManager.setAvailable();

const failingStopManager = new StateManager();
failingStopManager.setAvailable();

const settingManager = new StateManager();

const unsettingManager = new StateManager();
unsettingManager.setAvailable();

export const STATE_MANAGERS =
{
    STOPPED: stoppedManager,
    STARTING: startingManager,
    FAILING_START: failingStartManager,
    STARTED: startedManager,
    STOPPING: stoppingManager,
    FAILING_STOP: failingStopManager,
    SETTING: settingManager,
    UNSETTING: unsettingManager
};
