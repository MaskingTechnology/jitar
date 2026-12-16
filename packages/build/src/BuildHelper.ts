
import type { RuntimeConfiguration } from '@jitar/configuration';

import { type Application, ApplicationReader, type Segment } from './source';
import { RemoteModuleGenerator, SegmentGenerator } from './target';

import ApplicationNotRead from './errors/ApplicationNotRead';
import ApplicationModuleNotFound from './errors/ApplicationModuleNotFound';
import ApplicationSegmentNotFound from './errors/ApplicationSegmentNotFound';
import MixedModule from './errors/MixedModule';

import ProjectFileManager from './ProjectFileManager';

export default class BuildHelper
{
    readonly #fileManager: ProjectFileManager;
    readonly #applicationReader: ApplicationReader;

    #application?: Application;

    constructor(configuration: RuntimeConfiguration)
    {
        this.#fileManager = ProjectFileManager.fromConfiguration(configuration);
        this.#applicationReader = new ApplicationReader(this.#fileManager);
    }

    async readApplication(): Promise<void>
    {
        this.#application = await this.#applicationReader.read();
    }

    includesModule(filename: string): boolean
    {
        const application = this.#getApplication();
        const repository = application.repository;

        const module = repository.get(filename);

        return module !== undefined;
    }

    ignoresModule(filename: string): boolean
    {
        return this.#fileManager.source.matchesGlob(filename, this.#fileManager.sourceIgnores);
    }

    generateModuleCode(filename: string, segmentNames: string[] = []): string | undefined
    {
        // Only remote modules need generated code. In all other cases the original module must be used.

        const application = this.#getApplication();
        const module = application.repository.get(filename);

        if (module === undefined)
        {
            throw new ApplicationModuleNotFound(filename);
        }

        const segments = application.segmentation.getImplementationSegments(filename);
        const localSegments = segments.filter(segment => segmentNames.includes(segment.name));

        if (segments.length === 0)
        {
            return undefined;
        }

        if (localSegments.length === 0)
        {
            const generator = new RemoteModuleGenerator(module, segments);

            return generator.generate();
        }

        const procedures = this.#getProcedureNames(filename, segments);
        const localProcedures = this.#getProcedureNames(filename, localSegments);

        if (localProcedures.size < procedures.size)
        {
            // The original module would expose the code of the remote procedures
            throw new MixedModule(filename);
        }

        return undefined;
    }

    generateSegmentCode(segmentName: string): string
    {
        const application = this.#getApplication();

        const segment = application.segmentation.getSegment(segmentName);

        if (segment === undefined)
        {
            throw new ApplicationSegmentNotFound(segmentName);
        }

        const generator = new SegmentGenerator(segment);

        return generator.generate();
    }

    #getProcedureNames(filename: string, segments: Segment[]): Set<string>
    {
        const implementations = segments.flatMap(segment => segment.getModule(filename)!.implementations);

        return new Set(implementations.map(implementation => implementation.importKey));
    }

    #getApplication(): Application
    {
        if (this.#application === undefined)
        {
            throw new ApplicationNotRead();
        }

        return this.#application;
    }
}
