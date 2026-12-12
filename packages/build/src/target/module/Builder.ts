
import type { FileManager } from '@jitar/sourcing';

import type { Application, Module, Segment, Segmentation, ResourcesList } from '../../source';
import { FileHelper } from '../../utils';

import BuildingModuleFailed from './errors/BuildingModuleFailed';

import LocalGenerator from './LocalGenerator';
import RemoteGenerator from './RemoteGenerator';

export default class Builder
{
    readonly #targetFileManager: FileManager;
    readonly #fileHelper = new FileHelper();

    constructor(targetFileManager: FileManager)
    {
        this.#targetFileManager = targetFileManager;
    }

    async build(application: Application): Promise<void>
    {
        const repository = application.repository;
        const segmentation = application.segmentation;
        const resources = application.resources;

        const builds = repository.modules.map(module => this.#buildModule(module, resources, segmentation));

        await Promise.all(builds);
    }

    async #buildModule(module: Module, resources: ResourcesList, segmentation: Segmentation): Promise<void>
    {
        try
        {
            const segments = segmentation.getImplementationSegments(module.filename);

            // The common module overwrites the original module file.
            // Modules without implementations in any segment only need this module.

            const commonBuild = this.#buildCommonModule(module, resources, segmentation);

            if (segments.length === 0)
            {
                await commonBuild;

                return;
            }

            const segmentBuilds = segments.map(segment => this.#buildSegmentModule(module, resources, segment, segmentation));
            const remoteBuild = this.#buildRemoteModule(module, segments);

            await Promise.all([commonBuild, ...segmentBuilds, remoteBuild]);
        }
        catch (error: unknown)
        {
            throw new BuildingModuleFailed(module.filename, error);
        }
    }

    async #buildCommonModule(module: Module, resources: ResourcesList, segmentation: Segmentation): Promise<void>
    {
        const filename = module.filename;

        const generator = new LocalGenerator(module, resources, segmentation);
        const code = generator.generate();

        return this.#targetFileManager.write(filename, code);
    }

    async #buildSegmentModule(module: Module, resources: ResourcesList, segment: Segment, segmentation: Segmentation): Promise<void>
    {
        const filename = this.#fileHelper.addSubExtension(module.filename, segment.name);

        const generator = new LocalGenerator(module, resources, segmentation, segment);
        const code = generator.generate();

        return this.#targetFileManager.write(filename, code);
    }

    async #buildRemoteModule(module: Module, segments: Segment[]): Promise<void>
    {
        // The remote module contains calls to segmented procedures only

        const filename = this.#fileHelper.addSubExtension(module.filename, 'remote');
        
        const generator = new RemoteGenerator(module, segments);
        const code = generator.generate();

        return this.#targetFileManager.write(filename, code);
    }
}
