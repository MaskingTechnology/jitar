
import { ErrorConverter, type Request, Response as ResultResponse } from '@jitar/execution';
import { type AddWorkerRequest, ContentTypes } from '@jitar/runtime';
import type { Remote, State } from '@jitar/services';
import { File } from '@jitar/sourcing';

import HeaderKeys from './definitions/HeaderKeys';
import HeaderValues from './definitions/HeaderValues';
import MessageHeaderKeys from './definitions/MessageHeaderKeys';

import InvalidHealth from './errors/InvalidHealth';
import InvalidWorkerId from './errors/InvalidWorkerId';

import type HttpClient from './interfaces/HttpClient';

// A media type (RFC 9110, section 8.3.1): a type and subtype of token characters, optionally followed by parameters
const MEDIA_TYPE_PATTERN = /^[\w!#$%&'*+.^`|~-]+\/[\w!#$%&'*+.^`|~-]+(\s*;.*)?$/;

export default class HttpRemote implements Remote
{
    readonly #url: string;
    readonly #httpClient: HttpClient;

    readonly #errorConverter = new ErrorConverter();

    constructor(url: string, httpClient: HttpClient)
    {
        this.#url = url;
        this.#httpClient = httpClient;
    }

    async connect(): Promise<void>
    {
        // Every call opens its own connection
    }

    async disconnect(): Promise<void>
    {
        // Every call closes its own connection
    }

    async provide(filename: string): Promise<File>
    {
        const path = this.#encodePath(filename);
        const remoteUrl = `${this.#url}/${path}`;
        const options = { method: 'GET' };

        const response = await this.#callRemote(remoteUrl, options);
        const type = this.#extractFileType(response);
        const result = await response.arrayBuffer();
        const content = Buffer.from(result);

        return new File(filename, type, content);
    }

    async isHealthy(): Promise<boolean>
    {
        const remoteUrl = `${this.#url}/health/status`;
        const options = { method: 'GET' };

        const response = await this.#callRemote(remoteUrl, options);
        const healthy = await response.text();

        return healthy === 'true';
    }

    async getHealth(): Promise<Map<string, boolean>>
    {
        const remoteUrl = `${this.#url}/health`;
        const options = { method: 'GET' };

        const response = await this.#callRemote(remoteUrl, options);
        const health = await this.#parseHealthResponse(response);

        return new Map(Object.entries(health));
    }

    async addWorker(url: string, procedureNames: string[], trustKey?: string): Promise<string>
    {
        const remoteUrl = `${this.#url}/workers`;
        const body: AddWorkerRequest = { url, procedureNames, trustKey };
        const options =
        {
            method: 'POST',
            headers: { [HeaderKeys.CONTENT_TYPE]: HeaderValues.APPLICATION_JSON },
            body: JSON.stringify(body)
        };

        const response = await this.#callRemote(remoteUrl, options);

        return this.#parseWorkerId(response);
    }

    async reportWorker(id: string, state: State, trustKey?: string): Promise<void>
    {
        const remoteUrl = `${this.#url}/workers/${encodeURIComponent(id)}/report`;
        const body = { state };
        const options =
        {
            method: 'POST',
            headers: this.#createWorkerHeaders(trustKey),
            body: JSON.stringify(body)
        };

        await this.#callRemote(remoteUrl, options);
    }

    async removeWorker(id: string, trustKey?: string): Promise<void>
    {
        const remoteUrl = `${this.#url}/workers/${encodeURIComponent(id)}`;
        const options =
        {
            method: 'DELETE',
            headers: this.#createWorkerHeaders(trustKey)
        };

        await this.#callRemote(remoteUrl, options);
    }

    async run(request: Request): Promise<ResultResponse>
    {
        const fqn = this.#encodePath(request.fqn);
        const remoteUrl = `${this.#url}/rpc/${fqn}`;

        const headers =
        {
            ...Object.fromEntries(request.headers),
            [HeaderKeys.CONTENT_TYPE]: HeaderValues.APPLICATION_JSON,
            [HeaderKeys.JITAR_PROCEDURE_VERSION]: request.version.toString()
        };

        const body = JSON.stringify(Object.fromEntries(request.args));
        const options: RequestInit = { method: 'POST', redirect: 'manual', headers, body };

        // An error response is a result too, so it is not thrown
        const response = await this.#httpClient.execute(remoteUrl, options);
        const status = response.status;

        const result = await this.#getResponseResult(response);
        const resultHeaders = this.#createResponseHeaders(response);

        return new ResultResponse(status, result, resultHeaders);
    }

    #encodePath(path: string): string
    {
        // The segments are encoded separately, so the slashes keep separating them
        return path.split('/').map(segment => encodeURIComponent(segment)).join('/');
    }

    async #callRemote(remoteUrl: string, options: RequestInit): Promise<Response>
    {
        const response = await this.#httpClient.execute(remoteUrl, options);

        if (this.#isErrorResponse(response))
        {
            const result = await this.#getResponseResult(response);

            throw this.#errorConverter.fromStatus(response.status, String(result));
        }

        return response;
    }

    #extractFileType(response: Response): string
    {
        const type = response.headers.get(HeaderKeys.CONTENT_TYPE);

        // A missing or invalid type is served as a stream, so a browser downloads the file instead of interpreting it
        return type !== null && MEDIA_TYPE_PATTERN.test(type)
            ? type
            : HeaderValues.APPLICATION_STREAM;
    }

    // Every response that is not a JSON object with only boolean values is an invalid health, so the caller gets one kind of error
    async #parseHealthResponse(response: Response): Promise<Record<string, boolean>>
    {
        const health: unknown = await response.json().catch(() => undefined);

        if (this.#isHealthRecord(health) === false)
        {
            throw new InvalidHealth();
        }

        return health;
    }

    #isHealthRecord(value: unknown): value is Record<string, boolean>
    {
        if (typeof value !== 'object' || value === null || Array.isArray(value))
        {
            return false;
        }

        return Object.values(value).every(healthy => typeof healthy === 'boolean');
    }

    // Every response that is not JSON with a string id is an invalid worker id, so the caller gets one kind of error.
    // The content type is not checked: a body that is not JSON fails to parse.
    async #parseWorkerId(response: Response): Promise<string>
    {
        const result: { id?: unknown } | null | undefined = await response.json().catch(() => undefined);
        const id = result?.id;

        if (typeof id !== 'string')
        {
            throw new InvalidWorkerId();
        }

        return id;
    }

    #createWorkerHeaders(trustKey?: string): Record<string, string>
    {
        const headers: Record<string, string> = { [HeaderKeys.CONTENT_TYPE]: HeaderValues.APPLICATION_JSON };

        // A DELETE request has no body, so the trust key travels as a header for both calls
        if (trustKey !== undefined)
        {
            headers[HeaderKeys.JITAR_TRUST_KEY] = trustKey;
        }

        return headers;
    }

    #isErrorResponse(response: Response): boolean
    {
        return response.status < 200 || response.status > 399;
    }

    async #getResponseResult(response: Response): Promise<unknown>
    {
        const contentType = this.#extractResultType(response);

        switch (contentType)
        {
            case ContentTypes.UNDEFINED:
                return undefined;

            case ContentTypes.NULL:
                return null;

            case ContentTypes.JSON:
                return response.json();

            case ContentTypes.BOOLEAN:
                return await response.text() === 'true';

            case ContentTypes.NUMBER:
                return Number(await response.text());
        }

        return response.text();
    }

    #extractResultType(response: Response): string | undefined
    {
        const contentType = response.headers.get(HeaderKeys.JITAR_CONTENT_TYPE)
                         ?? response.headers.get(HeaderKeys.CONTENT_TYPE);

        // Only the media type itself is matched, exactly, so parameters (like a charset) and look-alikes are ignored
        return contentType?.split(';')[0].trim().toLowerCase();
    }

    #createResponseHeaders(response: Response): Map<string, string>
    {
        // The names are lower-cased by fetch
        const headers = [...response.headers].filter(([key]) => this.#isTransportHeader(key) === false);

        return new Map(headers);
    }

    #isTransportHeader(key: string): boolean
    {
        // The content types describe how the result was sent; it is decoded now, so they no longer apply
        return MessageHeaderKeys.includes(key)
            || key === HeaderKeys.CONTENT_TYPE
            || key === HeaderKeys.JITAR_CONTENT_TYPE;
    }
}
