
import { fileURLToPath } from 'node:url';

// A real application folder, used by the tests that need the local file system.

const applicationUrl = new URL('./application/', import.meta.url);
const applicationLocation = fileURLToPath(applicationUrl);

export const LOCATIONS =
{
    APPLICATION: applicationLocation,
    APPLICATION_URL: applicationUrl.href,
    REMOTE: 'http://remote.example.com'
};
