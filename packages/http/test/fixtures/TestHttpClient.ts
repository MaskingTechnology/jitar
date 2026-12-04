
import HttpClient from '../../src/interfaces/HttpClient';

import { HTTP_RESPONSES, NOT_FOUND } from './httpResponses.fixture';

export class TestHttpClient implements HttpClient
{
    #lastOptions?: object;

    // Exposed, so the tests can check what was sent (like the headers)
    get lastOptions() { return this.#lastOptions; }

    async execute(url: string, options: object): Promise<Response>
    {
        this.#lastOptions = options;

        return HTTP_RESPONSES[url] ?? NOT_FOUND;
    }
}
