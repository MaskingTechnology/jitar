
import type { ModuleImporter } from '@jitar/sourcing';

import StatusCodes from './definitions/StatusCodes';
import RunModes from './definitions/RunModes';

import ImplementationNotFound from './errors/ImplementationNotFound';
import InvalidSegment from './errors/InvalidSegment';
import ProcedureNotFound from './errors/ProcedureNotFound';
import StartingExecutionManagerFailed from './errors/StartingExecutionManagerFailed';
import StoppingExecutionManagerFailed from './errors/StoppingExecutionManagerFailed';

import type Runner from './interfaces/Runner';

import type Request from './models/Request';
import Response from './models/Response';
import Application from './models/Application';
import Segment from './models/Segment';
import type Class from './models/Class';
import type Procedure from './models/Procedure';
import type Implementation from './models/Implementation';
import type Version from './models/Version';

import ArgumentConstructor from './utils/ArgumentConstructor';
import ErrorConverter from './utils/ErrorConverter';

export default class ExecutionManager implements Runner
{
    readonly #moduleImporter: ModuleImporter;
    readonly #segmentFiles: string[];

    readonly #argumentConstructor: ArgumentConstructor = new ArgumentConstructor();
    readonly #errorConverter: ErrorConverter = new ErrorConverter();
    readonly #application: Application = new Application();

    constructor(moduleImporter: ModuleImporter, segmentFiles: string[] = [])
    {
        this.#moduleImporter = moduleImporter;
        this.#segmentFiles = segmentFiles;
    }

    async start(): Promise<void>
    {
        try
        {
            await this.#loadSegments();
        }
        catch (error: unknown)
        {
            throw new StartingExecutionManagerFailed(error);
        }
    }

    async stop(): Promise<void>
    {
        try
        {
            return this.#clearSegments();
        }
        catch (error: unknown)
        {
            throw new StoppingExecutionManagerFailed(error);
        }
    }

    async loadSegment(filename: string): Promise<void>
    {
        const segment = await this.#importSegment(filename);

        this.#application.addSegment(segment);
    }

    addSegment(segment: Segment): void
    {
        this.#validateSegment(segment);

        this.#application.addSegment(segment);
    }

    getClassNames(): string[]
    {
        return this.#application.getClassNames();
    }

    hasClass(fqn: string): boolean
    {
        return this.#application.hasClass(fqn);
    }

    getClass(fqn: string): Class | undefined
    {
        return this.#application.getClass(fqn);
    }

    getClassByImplementation(implementation: Function): Class | undefined
    {
        return this.#application.getClassByImplementation(implementation);
    }

    getExposedProcedureNames(): string[]
    {
        return this.#application.getExposedProcedureNames();
    }

    hasExposedProcedure(fqn: string): boolean
    {
        return this.#application.hasExposedProcedure(fqn);
    }

    getProcedure(fqn: string): Procedure | undefined
    {
        // Includes private procedures, so the caller can enforce the access level (see LocalWorker)
        return this.#application.getProcedure(fqn);
    }

    async run(request: Request): Promise<Response>
    {
        // Access levels are not enforced here, but by the caller (see LocalWorker)
        const implementation = this.#getImplementation(request.fqn, request.version);

        const args: unknown[] = this.#argumentConstructor.extract(implementation.parameters, request.args);

        if (request.mode === RunModes.DRY)
        {
            return new Response(StatusCodes.OK, undefined);
        }

        return this.#runImplementation(request, implementation, args);
    }

    async #loadSegments(): Promise<void>
    {
        // All segments are imported before any is added, so a failure leaves the application unchanged
        const segments = await Promise.all(this.#segmentFiles.map(filename => this.#importSegment(filename)));

        segments.forEach(segment => this.#application.addSegment(segment));
    }

    async #importSegment(filename: string): Promise<Segment>
    {
        const module = await this.#moduleImporter.import(filename);
        const segment = module.default;

        this.#validateSegment(segment, filename);

        return segment as Segment;
    }

    #validateSegment(segment: unknown, filename?: string): void
    {
        if ((segment instanceof Segment) === false)
        {
            throw new InvalidSegment(filename);
        }
    }

    #clearSegments(): void
    {
        this.#application.clearSegments();
    }

    #getImplementation(fqn: string, version: Version): Implementation
    {
        const procedure = this.#application.getProcedure(fqn);

        if (procedure === undefined)
        {
            throw new ProcedureNotFound(fqn);
        }

        const implementation = procedure.getImplementation(version);

        if (implementation === undefined)
        {
            throw new ImplementationNotFound(procedure.fqn, version.toString());
        }

        return implementation;
    }

    async #runImplementation(request: Request, implementation: Implementation, args: unknown[]): Promise<Response>
    {
        try
        {
            const result = await implementation.executable.call(request, ...args);

            return new Response(StatusCodes.OK, result);
        }
        catch (error: unknown)
        {
            const status = this.#errorConverter.toStatus(error);

            return new Response(status, error);
        }
    }
}
