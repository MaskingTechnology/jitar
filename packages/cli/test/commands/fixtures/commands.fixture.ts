
import type Command from '../../../src/interfaces/Command';
import BuildApp from '../../../src/commands/BuildApp';
import InitApp from '../../../src/commands/InitApp';
import ShowAbout from '../../../src/commands/ShowAbout';
import ShowHelp from '../../../src/commands/ShowHelp';
import ShowVersion from '../../../src/commands/ShowVersion';
import StartServer from '../../../src/commands/StartServer';

import { buildManager } from './buildManagers.fixture';
import { configurationManager } from './configurationManagers.fixture';
import DummyCommand from './DummyCommand';
import { failingStopHttpServerBuilder, httpServerBuilder } from './httpServerBuilders.fixture';
import { initManager } from './initManagers.fixture';
import { logger } from './loggers.fixture';
import { serverBuilder } from './serverBuilders.fixture';
import { VALUES } from './values.fixture';

const simpleCommand = new DummyCommand('simple', 'Command without options.');

const complexCommand = new DummyCommand('complex', 'Command with options.',
[
    { key: '--required', required: true, description: 'Required option' },
    { key: '--optional', required: false, description: 'Optional option' },
    { key: '--default', required: false, description: 'Option with default', defaultValue: 'value' },
    { key: '--falsy', required: false, description: 'Option with falsy default', defaultValue: '0' }
]);

const helpCommands = new Set<Command>([simpleCommand, complexCommand]);

export const COMMANDS =
{
    SHOW_HELP: new ShowHelp(helpCommands),
    SHOW_ABOUT: new ShowAbout(),
    SHOW_VERSION: new ShowVersion(VALUES.VERSION_NUMBER),
    INIT_APP: new InitApp(initManager),
    BUILD_APP: new BuildApp(configurationManager, buildManager),
    START_SERVER: new StartServer(configurationManager, serverBuilder, httpServerBuilder),
    // A command remembers that it is shutting down, so every shutdown test has its own instance
    STOPPABLE_START_SERVER: new StartServer(configurationManager, serverBuilder, httpServerBuilder),
    FAILING_STOP_START_SERVER: new StartServer(configurationManager, serverBuilder, failingStopHttpServerBuilder, logger)
};
