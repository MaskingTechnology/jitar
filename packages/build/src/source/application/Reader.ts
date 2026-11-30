
import { Files } from '@jitar/sourcing';

import { ResourceReader } from '../resource';
import { ModuleReader } from '../module';
import { SegmentReader } from '../segment';

import type ProjectFileManager from '../../ProjectFileManager';
import Application from './models/Application';

export default class Reader
{
    readonly #projectFileManager: ProjectFileManager;

    constructor(projectFileManager: ProjectFileManager)
    {
        this.#projectFileManager = projectFileManager;
    }

    async read(): Promise<Application>
    {
        const sourceFileManager = this.#projectFileManager.source;
        const resourceFileManager = this.#projectFileManager.resource;
        const segmentFileManager = this.#projectFileManager.segment;

        const moduleFiles = await sourceFileManager.filterWithIgnores(Files.MODULE_PATTERN, this.#projectFileManager.sourceIgnores);
        const resourceFiles = await resourceFileManager.filter(Files.RESOURCE_PATTERN);
        const segmentFiles = await segmentFileManager.filter(Files.SEGMENT_PATTERN);

        const moduleReader = new ModuleReader(sourceFileManager);
        const repository = await moduleReader.readAll(moduleFiles);

        const resourceReader = new ResourceReader(resourceFileManager, sourceFileManager);
        const resources = await resourceReader.readAll(resourceFiles);

        const segmentReader = new SegmentReader(segmentFileManager, sourceFileManager, repository);
        const segmentation = await segmentReader.readAll(segmentFiles);

        return new Application(repository, resources, segmentation);
    }
}
