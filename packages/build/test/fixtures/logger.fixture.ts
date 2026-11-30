
import { Logger, LogLevels } from '@jitar/logging';

import MemoryWriter from './MemoryWriter';

export const writer = new MemoryWriter();

export const logger = new Logger(LogLevels.INFO, writer);
