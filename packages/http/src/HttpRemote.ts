
import { ErrorConverter, type Request, Response as ResultResponse } from '@jitar/execution';
import type { AddWorkerRequest } from '@jitar/runtime';
import type { Remote, State } from '@jitar/services';
import { File } from '@jitar/sourcing';
import { Validator } from '@jitar/validation';

import HeaderKeys from './definitions/HeaderKeys';
import HeaderValues from './definitions/HeaderValues';
import InvalidWorkerId from './errors/InvalidWorkerId';
import type HttpClient from './interfaces/HttpClient';

export default class HttpRemote implements Remote
{
    readonly #url: string;
    readonly #httpClient: HttpClient;
    
    readonly #errorConverter = new ErrorConverter();
    readonly #validator = new Validator();

    constructor(url: string, httpClient: HttpClient)
    {
        this.#url = url;
        this.#httpClient = httpClient;
    }

    connect(): Promise<void>
    {
        return Promise.resolve();
    }

    disconnect(): Promise<void>
    {
        return Promise.resolve();
    }

    async provide(filename: string): Promise<File>
    {
        const path = this.#encodePath(filename);
        const remoteUrl = `${this.#url}/${path}`;
        const options = { method: 'GET' };

        const response = await this.#callRemote(remoteUrl, options);
        const type = response.headers.get(HeaderKeys.CONTENT_TYPE) ?? HeaderValues.APPLICATION_STREAM;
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
        const health = await response.json();

        return new Map(Object.entries(health));
    }

    async addWorker(url: string, procedureNames: string[], trustKey?: string): Promise<string>
    {
        const remoteUrl = `${this.#url}/workers`;
        const body: AddWorkerRequest = { url, procedureNames, trustKey };
        const options =
        {
            method: 'POST',
            headers: { 'Content-Type': HeaderValues.APPLICATION_JSON },
            body: JSON.stringify(body)
        };

        const response = await this.#callRemote(remoteUrl, options);
        const result = await this.#parseWorkerResponse(response);

        const validation = this.#validator.validate(result,
        {
            id: { type: 'string', required: true }
        });

        if (validation.valid === false)
        {
            throw new InvalidWorkerId();
        }
        
        return (result as { id: string }).id;
    }

    async reportWorker(id: string, state: State, trustKey?: string): Promise<void>
    {
        const remoteUrl = `${this.#url}/workers/${id}/report`;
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
        const remoteUrl = `${this.#url}/workers/${id}`;
        const options =
        {
            method: 'DELETE',
            headers: this.#createWorkerHeaders(trustKey)
        };

        await this.#callRemote(remoteUrl, options);
    }

    async run(request: Request): Promise<ResultResponse>
    {
        const versionString = request.version.toString();
        const argsObject = Object.fromEntries(request.args);
        const headersObject = Object.fromEntries(request.headers);

        headersObject[HeaderKeys.CONTENT_TYPE] = HeaderValues.APPLICATION_JSON;
        headersObject[HeaderKeys.JITAR_PROCEDURE_VERSION] = versionString;

        const remoteUrl = `${this.#url}/rpc/${request.fqn}`;
        const body = await this.#createRequestBody(argsObject);
        const options: RequestInit =
        {
            method: 'POST',
            redirect: 'manual',
            headers: headersObject,
            body: body
        };

        const response = await this.#callRemote(remoteUrl, options, false);
        const status = response.status;

        const result = await this.#getResponseResult(response);
        const headers = this.#createResponseHeaders(response);

        return new ResultResponse(status, result, headers);
    }

    #encodePath(filename: string): string
    {
        // The segments are encoded separately, so the slashes keep separating them
        return filename.split('/').map(segment => encodeURIComponent(segment)).join('/');
    }

    async #callRemote(remoteUrl: string, options: RequestInit, throwOnError = true): Promise<Response>
    {
        const response = await this.#httpClient.execute(remoteUrl, options);

        if (throwOnError && this.#isErrorResponse(response))
        {
            const result = await this.#getResponseResult(response);

            throw this.#errorConverter.fromStatus(response.status, String(result));
        }

        return response;
    }

    // Every response that cannot be parsed as JSON is an invalid worker id, so the caller gets one kind of error.
    // The content type is not checked: a body that is not JSON fails here, or fails the id validation after.
    async #parseWorkerResponse(response: Response): Promise<unknown>
    {
        try
        {
            return await response.json();
        }
        catch
        {
            throw new InvalidWorkerId();
        }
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

    async #createRequestBody(body: unknown): Promise<string>
    {
        return JSON.stringify(body);
    }

    async #getResponseResult(response: Response): Promise<unknown>
    {
        const contentType = response.headers.get(HeaderKeys.JITAR_CONTENT_TYPE)
                         ?? response.headers.get(HeaderKeys.CONTENT_TYPE);

        if (contentType?.includes('undefined'))
        {
            return undefined;
        }

        if (contentType?.includes('null'))
        {
            return null;
        }

        if (contentType?.includes('json'))
        {
            return response.json();
        }

        const content = await response.text();

        if (contentType?.includes('boolean'))
        {
            return content === 'true';
        }

        if (contentType?.includes('number'))
        {
            return Number(content);
        }

        return content;
    }

    #createResponseHeaders(response: Response): Map<string, string>
    {
        const headers = new Map();

        for (const [name, value] of response.headers)
        {
            headers.set(name, value);
        }

        return headers;
    }
}
