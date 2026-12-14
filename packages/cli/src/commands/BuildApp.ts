
import { BuildManager } from '@jitar/build';
import { LocalConfigurationManager } from '@jitar/configuration';

import type ArgumentProcessor from '../ArgumentProcessor';
import RuntimeOptions from '../definitions/RuntimeOptions';
import type Command from '../interfaces/Command';
import RuntimeSettingsLoader from '../utils/RuntimeSettingsLoader';

export default class BuildApp implements Command
{
    readonly name = 'build';
    readonly description = 'Builds the application (creates segment bundles).';
    readonly options = [...RuntimeOptions];

    readonly #runtimeSettingsLoader: RuntimeSettingsLoader;
    readonly #buildManager: BuildManager;

    constructor(
        configurationManager: LocalConfigurationManager = new LocalConfigurationManager(),
        buildManager: BuildManager = new BuildManager())
    {
        this.#runtimeSettingsLoader = new RuntimeSettingsLoader(configurationManager);
        this.#buildManager = buildManager;
    }

    async execute(args: ArgumentProcessor): Promise<void>
    {
        const { configuration, logLevel } = await this.#runtimeSettingsLoader.load(args);

        return this.#buildManager.build(configuration, logLevel);
    }
}
