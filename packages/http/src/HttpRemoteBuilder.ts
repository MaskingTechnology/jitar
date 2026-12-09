
import type { Remote, RemoteBuilder } from '@jitar/services';

import FetchHttpClient from './FetchHttpClient';
import HttpRemote from './HttpRemote';

import type HttpClient from './interfaces/HttpClient';

export default class HttpRemoteBuilder implements RemoteBuilder
{
    readonly #httpClient: HttpClient;

    constructor(httpClient: HttpClient = new FetchHttpClient())
    {
        this.#httpClient = httpClient;
    }

    build(url: string): Remote
    {
        return new HttpRemote(url, this.#httpClient);
    }
}
