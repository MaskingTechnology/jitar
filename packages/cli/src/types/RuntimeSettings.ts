
import type { RuntimeConfiguration } from '@jitar/configuration';
import type { LogLevel } from '@jitar/logging';

type RuntimeSettings =
{
    readonly configuration: RuntimeConfiguration;
    readonly logLevel?: LogLevel;
};

export default RuntimeSettings;
