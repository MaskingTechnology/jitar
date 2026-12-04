
import ClientBuilder from '../../../src/client/ClientBuilder';

import { SEGMENTS, TestMiddleware, VALUES, REMOTE_BUILDERS } from '../../fixtures';

const remoteUrl = VALUES.REMOTE_URL;

export const CLIENT_BUILDERS =
{
    GENERAL: new ClientBuilder(REMOTE_BUILDERS.GENERAL)
};

export const CLIENT_CONFIGURATIONS =
{
    MINIMAL: { remoteUrl },
    COMPLETE: { remoteUrl, segments: [SEGMENTS.GENERAL], middleware: [new TestMiddleware()] }
};
