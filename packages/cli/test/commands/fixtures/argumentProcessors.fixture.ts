
import ArgumentProcessor from '../../../src/ArgumentProcessor';

import { VALUES } from './values.fixture';

const invalidLogLevel = `--log-level=${VALUES.INVALID_LOG_LEVEL}`;

export const ARGUMENT_PROCESSORS =
{
    EMPTY: new ArgumentProcessor(['node', 'script']),

    HELP: new ArgumentProcessor(['node', 'script', 'help']),
    HELP_SIMPLE: new ArgumentProcessor(['node', 'script', 'help', 'simple']),
    HELP_COMPLEX: new ArgumentProcessor(['node', 'script', 'help', 'complex']),
    HELP_UNKNOWN: new ArgumentProcessor(['node', 'script', 'help', 'unknown']),

    INIT: new ArgumentProcessor(['node', 'script', 'init', `--name=${VALUES.PROJECT_NAME}`, `--template=${VALUES.TEMPLATE_NAME}`]),
    INIT_WITH_LOCATION: new ArgumentProcessor(['node', 'script', 'init', `--name=${VALUES.PROJECT_NAME}`, `--template=${VALUES.TEMPLATE_NAME}`, `--location=${VALUES.LOCATION}`]),
    INIT_WITHOUT_NAME: new ArgumentProcessor(['node', 'script', 'init', '--template=react']),
    INIT_WITHOUT_TEMPLATE: new ArgumentProcessor(['node', 'script', 'init', '--name=app']),

    BUILD: new ArgumentProcessor(['node', 'script', 'build', `--env-file=${VALUES.ENVIRONMENT_FILE}`, `--config=${VALUES.CONFIG_FILE}`, `--log-level=${VALUES.LOG_LEVEL}`]),
    BUILD_WITHOUT_OPTIONS: new ArgumentProcessor(['node', 'script', 'build']),
    BUILD_INVALID_LOG_LEVEL:new ArgumentProcessor(['node', 'script', 'build', invalidLogLevel]),
    BUILD_INVALID_LOG_LEVEL_SPACED: new ArgumentProcessor(['node', 'script', 'build', '--log-level', VALUES.INVALID_LOG_LEVEL]),

    START_HTTP_SERVICE: new ArgumentProcessor(['node', 'script', 'start', '--service', VALUES.HTTP_SERVICE_FILE, '--env-file', VALUES.ENVIRONMENT_FILE, '--config', VALUES.CONFIG_FILE, '--log-level', VALUES.LOG_LEVEL]),
    START_DEFAULT_SERVICE: new ArgumentProcessor(['node', 'script', 'start', `--service=${VALUES.DEFAULT_SERVICE_FILE}`]),
    START_WITHOUT_SERVICE:new ArgumentProcessor(['node', 'script', 'start']),
    START_INVALID_LOG_LEVEL: new ArgumentProcessor(['node', 'script', 'start', '--service=services/standalone.json', invalidLogLevel]),
    START_INVALID_LOG_LEVEL_SPACED: new ArgumentProcessor(['node', 'script', 'start', '--service', 'services/standalone.json', '--log-level', VALUES.INVALID_LOG_LEVEL])
};
