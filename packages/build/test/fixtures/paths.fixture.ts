
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// The BuildHelper creates its own local file managers, so it reads a real application from disk.
const applicationRoot = fileURLToPath(new URL('./application', import.meta.url));

export const PATHS =
{
    ROOT: applicationRoot,
    SOURCE: './src',
    TARGET: './dist',
    SEGMENTS: './segments',
    INVALID_SEGMENTS: './invalidSegments',
    RESOURCES: './resources',
    INVALID_SEGMENT_FILE: path.join(applicationRoot, 'invalidSegments', 'bank.json').replaceAll(path.win32.sep, path.posix.sep)
};
