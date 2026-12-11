
import { HEALTH_CHECKS } from './healthChecks.fixture';

const emptyResult = new Map<string, boolean>();

const goodResult = new Map<string, boolean>()
    .set(HEALTH_CHECKS.GOOD.name, true);

const replacedResult = new Map<string, boolean>()
    .set(HEALTH_CHECKS.DUPLICATE_NAME.name, false);

const configuredResult = new Map<string, boolean>()
    .set(HEALTH_CHECKS.GOOD.name, true)
    .set(HEALTH_CHECKS.BAD.name, false);

const mixedResult = new Map<string, boolean>()
    .set(HEALTH_CHECKS.GOOD.name, true)
    .set(HEALTH_CHECKS.BAD.name, false)
    .set(HEALTH_CHECKS.ERROR.name, false)
    .set(HEALTH_CHECKS.TIMED_OUT.name, false)
    .set(HEALTH_CHECKS.IN_TIME.name, true);

export const HEALTH_RESULTS =
{
    EMPTY: emptyResult,
    GOOD: goodResult,
    REPLACED: replacedResult,
    CONFIGURED: configuredResult,
    MIXED: mixedResult
};
