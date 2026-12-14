
import RuntimeSettingsLoader from '../../../src/utils/RuntimeSettingsLoader';

// The memory configuration manager of the command tests records the files it is asked for
import { configurationManager } from '../../commands/fixtures';

export { configurationManager, CONFIGURATIONS } from '../../commands/fixtures';

export const runtimeSettingsLoader = new RuntimeSettingsLoader(configurationManager);
