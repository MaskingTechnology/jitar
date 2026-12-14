
import { Logger, LogLevels, MemoryWriter } from '@jitar/logging';

// Keeps the logged messages, because the logger of a command writes to the real console by default
export const logWriter = new MemoryWriter();

export const logger = new Logger(LogLevels.INFO, logWriter);
