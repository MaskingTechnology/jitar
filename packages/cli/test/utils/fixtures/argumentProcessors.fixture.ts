
import ArgumentProcessor from '../../../src/ArgumentProcessor';

import { VALUES } from './values.fixture';

export const ARGUMENT_PROCESSORS =
{
    ASSIGNED_OPTIONS: new ArgumentProcessor(['node', 'script', 'command', `--env-file=${VALUES.ENVIRONMENT_FILE}`, `--config=${VALUES.CONFIG_FILE}`, `--log-level=${VALUES.LOG_LEVEL}`]),
    SPACED_OPTIONS: new ArgumentProcessor(['node', 'script', 'command', '--env-file', VALUES.ENVIRONMENT_FILE, '--config', VALUES.CONFIG_FILE, '--log-level', VALUES.LOG_LEVEL]),
    NO_OPTIONS: new ArgumentProcessor(['node', 'script', 'command']),
    INVALID_LOG_LEVEL: new ArgumentProcessor(['node', 'script', 'command', `--env-file=${VALUES.ENVIRONMENT_FILE}`, `--log-level=${VALUES.INVALID_LOG_LEVEL}`])
};
