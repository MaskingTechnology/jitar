
import HttpRemote from '../../src/HttpRemote';

import { TestHttpClient } from './TestHttpClient';
import { VALUES } from './values.fixture';

export const httpClient = new TestHttpClient();

const urls = VALUES.REMOTE_URLS;

export const HTTP_REMOTES =
{
    DEFAULT: new HttpRemote(urls.DEFAULT, httpClient),
    UNHEALTHY: new HttpRemote(urls.UNHEALTHY, httpClient),
    FAILING: new HttpRemote(urls.FAILING, httpClient),
    INVALID_WORKER_ID: new HttpRemote(urls.INVALID_WORKER_ID, httpClient),
    NON_JSON_WORKER_ID: new HttpRemote(urls.NON_JSON_WORKER_ID, httpClient),
    EMPTY_BODY_WORKER_ID: new HttpRemote(urls.EMPTY_BODY_WORKER_ID, httpClient),
    MALFORMED_JSON_WORKER_ID: new HttpRemote(urls.MALFORMED_JSON_WORKER_ID, httpClient)
};
