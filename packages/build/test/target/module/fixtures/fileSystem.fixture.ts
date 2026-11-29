
import MemoryFileSystem from './MemoryFileSystem';
import { PATHS } from './paths.fixture';

export const fileSystem = new MemoryFileSystem(PATHS.TARGET);
