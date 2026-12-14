
import type Option from '../types/Option';

// The options of every command that loads the runtime, read by the RuntimeSettingsLoader
const RuntimeOptions: Option[] =
[
    { key: '--env-file', required: false, description: 'Path to the environment file' },
    { key: '--config', required: false, description: 'Path to the configuration file', defaultValue: 'jitar.json' },
    { key: '--log-level', required: false, description: 'Level of logging [info, debug, warn, error, fatal]', defaultValue: 'info' }
];

export default RuntimeOptions;
