
import type HttpClient from '../../src/interfaces/HttpClient';

import { HTTP_RESPONSES, NOT_FOUND } from './httpResponses.fixture';

export class TestHttpClient implements HttpClient
{
    #lastUrl?: string;
    #lastOptions?: RequestInit;

    // Exposed, so the tests can check what was sent
    get lastUrl() { return this.#lastUrl; }

    get lastOptions() { return this.#lastOptions; }

    async execute(url: string, options?: RequestInit): Promise<Response>
    {
        this.#lastUrl = url;
        this.#lastOptions = options;

        const response = HTTP_RESPONSES[url] ?? NOT_FOUND;

        return response.clone();
    }
}
