
import { ProcedureNotAccessible, Request, type Response, RunModes, StatusCodes, VersionParser } from '@jitar/execution';
import { HeaderKeys } from '@jitar/services';

import RuntimeAlreadyRegistered from './errors/RuntimeAlreadyRegistered';

export default abstract class Runtime
{
    readonly #versionParser = new VersionParser();

    constructor()
    {
        this.#registerGlobals();
    }

    #registerGlobals(): void
    {
        // These globals are only used by the remote implementations.
        // The reason we use them is to decouple the runtime from the remote implementations.
        // This way, remote implementations can be bundled separately from Jitar.

        const globals = globalThis as Record<string, unknown>;

        // One runtime per process lifetime: a second one would silently take over the remote calls of the first.
        // The globals are never released, not even on stop, so a stopped runtime can't be replaced.
        if (globals.__run !== undefined)
        {
            throw new RuntimeAlreadyRegistered();
        }

        globals.__run = this.#run.bind(this);
        globals.ProcedureNotAccessible = ProcedureNotAccessible;
    }

    abstract getTrustKey(): string | undefined;

    abstract runInternal(request: Request): Promise<Response>;

    async #run(fqn: string, versionNumber: string, args: Record<string, unknown>, sourceRequest?: Request): Promise<unknown>
    {
        const version = this.#versionParser.parse(versionNumber);
        const argsMap = new Map<string, unknown>(Object.entries(args));
        const headersMap = sourceRequest instanceof Request ? sourceRequest.headers : new Map();

        const targetRequest = new Request(fqn, version, argsMap, headersMap, RunModes.NORMAL);
        const trustKey = this.getTrustKey();

        if (trustKey !== undefined)
        {
            targetRequest.setHeader(HeaderKeys.JITAR_TRUST_KEY, trustKey);
        }

        const targetResponse = await this.runInternal(targetRequest);

        if (targetResponse.status !== StatusCodes.OK)
        {
            throw targetResponse.result;
        }
        
        return targetResponse.result;
    }
}
