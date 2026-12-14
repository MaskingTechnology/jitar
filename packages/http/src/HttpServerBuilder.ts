
import type { Server } from '@jitar/runtime';

import HttpServer from './HttpServer';

import type HttpConfiguration from './types/HttpConfiguration';

export default class HttpServerBuilder
{
    build(server: Server, configuration: HttpConfiguration): HttpServer
    {
        return new HttpServer(server, configuration);
    }
}
