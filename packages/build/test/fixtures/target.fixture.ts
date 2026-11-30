
import { FileManager } from '@jitar/sourcing';

import TestFileSystem from './TestFileSystem';

import { PATHS } from './paths.fixture';

// In-memory target location for the builders. Every spec file gets its own instance,
// because Vitest isolates the modules per spec file.
export const targetFileSystem = new TestFileSystem(PATHS.MEMORY_TARGET);

export const targetFileManager = new FileManager(targetFileSystem, '', PATHS.MEMORY_TARGET);
