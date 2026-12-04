
import { File } from '@jitar/sourcing';

const indexFile = new File('index.html', 'text/html', '<html></html>');

// The files that can be read through the MemorySourcingManager, by path.
const files: Record<string, File> =
{
    'index.html': indexFile
};

// The paths the MemorySourcingManager finds for a glob pattern.
const patterns: Record<string, string[]> =
{
    '*.html': ['index.html']
};

export const ASSETS =
{
    FILES: files,
    PATTERNS: patterns,
    INDEX: indexFile
};
