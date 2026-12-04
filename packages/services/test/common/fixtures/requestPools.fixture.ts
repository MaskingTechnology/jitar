
import RequestPool from '../../../src/common/RequestPool';

import { RUNNERS } from './runners.fixture';

const generalPool = new RequestPool(RUNNERS.ECHO);
generalPool.start();

const notStartedPool = new RequestPool(RUNNERS.HOLDING_NOT_STARTED);

const limitedPool = new RequestPool(RUNNERS.HOLDING_LIMITED, 1);
limitedPool.start();

// Not started, so the requests stay queued until it stops
const stoppingPool = new RequestPool(RUNNERS.HOLDING_STOPPING);

const failingPool = new RequestPool(RUNNERS.FAILING);
failingPool.start();

export const REQUEST_POOLS =
{
    GENERAL: generalPool,
    NOT_STARTED: notStartedPool,
    LIMITED: limitedPool,
    STOPPING: stoppingPool,
    FAILING: failingPool
};
