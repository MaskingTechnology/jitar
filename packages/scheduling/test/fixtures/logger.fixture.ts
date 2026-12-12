
import { Logger, LogLevels, MemoryWriter } from '@jitar/logging';

export const writer = new MemoryWriter();

export const logger = new Logger(LogLevels.WARN, writer);
