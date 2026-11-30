
import type { RuntimeConfiguration } from '@jitar/configuration';

import { Application, ApplicationReader } from './source';
import { LocalModuleGenerator, RemoteModuleGenerator, SegmentGenerator } from './target';

import ApplicationNotRead from './errors/ApplicationNotRead';
import ApplicationModuleNotFound from './errors/ApplicationModuleNotFound';
import ApplicationSegmentNotFound from './errors/ApplicationSegmentNotFound';

import ProjectFileManager from './ProjectFileManager';

export default class BuildHelper
{
    readonly #applicationReader: ApplicationReader;

    #application?: Application;

    constructor(configuration: RuntimeConfiguration)
    {
        const fileManager = ProjectFileManager.fromConfiguration(configuration);

        this.#applicationReader = new ApplicationReader(fileManager);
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

    generateModuleCode(filename: string, segmentNames: string[] = []): string
    {
        const application = this.#getApplication();
        const repository = application.repository;

        const module = repository.get(filename);

        if (module === undefined)
        {
            throw new ApplicationModuleNotFound(filename);
        }

        const resources = application.resources;
        const segmentation = application.segmentation;

        // Only segments with implementations of the module result in segment and remote modules.
        // Modules with classes only, or modules that are part of a segment through a re-export,
        // keep their common code. This must stay in line with the module builder.

        const segments = segmentation.getSegments(filename)
            .filter(segment => segment.getModule(filename)?.hasImplementations());

        if (segments.length === 0)
        {
            const generator = new LocalModuleGenerator(module, resources, segmentation);

            return generator.generate();
        }

        const segment = segments.find(segment => segmentNames.includes(segment.name));

        if (segment === undefined)
        {
            const generator = new RemoteModuleGenerator(module, segments);
            
            return generator.generate();
        }

        const generator = new LocalModuleGenerator(module, resources, segmentation, segment);

        return generator.generate();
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

    #getApplication(): Application
    {
        if (this.#application === undefined)
        {
            throw new ApplicationNotRead();
        }

        return this.#application;
    }
}
