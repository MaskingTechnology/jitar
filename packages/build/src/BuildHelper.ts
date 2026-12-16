
import type { RuntimeConfiguration } from '@jitar/configuration';

import { type Application, ApplicationReader } from './source';
import { LocalModuleGenerator, RemoteModuleGenerator, SegmentGenerator } from './target';

import ApplicationNotRead from './errors/ApplicationNotRead';
import ApplicationModuleNotFound from './errors/ApplicationModuleNotFound';
import ApplicationSegmentNotFound from './errors/ApplicationSegmentNotFound';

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

        const segments = segmentation.getImplementationSegments(filename);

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
