
import type { LocalConfigurationManager } from '@jitar/configuration';
import { type LogLevel, LogLevelParser } from '@jitar/logging';

import type ArgumentProcessor from '../ArgumentProcessor';
import type RuntimeSettings from '../types/RuntimeSettings';

// Shared by the commands that load the runtime (see RuntimeOptions), so they read these options the same way
export default class RuntimeSettingsLoader
{
    readonly #configurationManager: LocalConfigurationManager;
    readonly #logLevelParser = new LogLevelParser();

    constructor(configurationManager: LocalConfigurationManager)
    {
        this.#configurationManager = configurationManager;
    }

    async load(args: ArgumentProcessor): Promise<RuntimeSettings>
    {
        const environmentFile = args.getOptionalArgument('--env-file');
        const runtimeConfigFile = args.getOptionalArgument('--config');

        // Parsed first, so an invalid log level is reported before any file is read
        const logLevel = this.#parseLogLevel(args.getOptionalArgument('--log-level'));

        await this.#configurationManager.configureEnvironment(environmentFile);

        const configuration = await this.#configurationManager.getRuntimeConfiguration(runtimeConfigFile);

        return { configuration, logLevel };
    }

    #parseLogLevel(logLevel: string | undefined): LogLevel | undefined
    {
        if (logLevel === undefined)
        {
            return;
        }

        return this.#logLevelParser.parse(logLevel);
    }
}
