
import { BuildManager } from '@jitar/build';
import { LocalConfigurationManager } from '@jitar/configuration';
import { type LogLevel, LogLevelParser } from '@jitar/logging';

import type ArgumentProcessor from '../ArgumentProcessor';
import type Command from '../interfaces/Command';

export default class BuildApp implements Command
{
    readonly name = 'build';
    readonly description = 'Builds the application (creates segment bundles).';
    readonly options =
    [
        { key: '--env-file', required: false, description: 'Path to the environment file' },
        { key: '--config', required: false, description: 'Path to the configuration file', defaultValue: 'jitar.json' },
        { key: '--log-level', required: false, description: 'Level of logging [info, debug, warn, error, fatal]', defaultValue: 'info' }
    ];

    readonly #configurationManager: LocalConfigurationManager;
    readonly #buildManager: BuildManager;

    constructor(
        configurationManager: LocalConfigurationManager = new LocalConfigurationManager(),
        buildManager: BuildManager = new BuildManager())
    {
        this.#configurationManager = configurationManager;
        this.#buildManager = buildManager;
    }

    async execute(args: ArgumentProcessor): Promise<void>
    {
        const environmentFile = args.getOptionalArgument('--env-file', undefined);
        const runtimeConfigFile = args.getOptionalArgument('--config', undefined);

        const logLevelString = args.getOptionalArgument('--log-level', undefined);
        const logLevel = this.#parseLogLevel(logLevelString);

        await this.#configurationManager.configureEnvironment(environmentFile);

        const configuration = await this.#configurationManager.getRuntimeConfiguration(runtimeConfigFile);

        return this.#buildManager.build(configuration, logLevel);
    }

    #parseLogLevel(logLevel: string | undefined): LogLevel | undefined
    {
        if (logLevel === undefined)
        {
            return;
        }

        const logLevelParser = new LogLevelParser();

        return logLevelParser.parse(logLevel);
    }
}
