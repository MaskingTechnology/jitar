
import { fileURLToPath } from 'node:url';

// A real application folder, used by the tests that need the local file system.

const applicationUrl = new URL('./application/', import.meta.url);
const applicationPath = fileURLToPath(applicationUrl);

export const ROOTS =
{
    APPLICATION_PATH: applicationPath,
    APPLICATION_URL: applicationUrl.href,
    REMOTE_URL: 'http://remote.example.com'
};
