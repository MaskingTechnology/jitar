
import { ESFunction, ESClass, ESDeclaration } from '@jitar/analysis';
import { AccessLevels, VersionParser } from '@jitar/execution';
import type { FileManager } from '@jitar/sourcing';

import { Defaults, Files, Keywords } from '../../definitions';
import { FileHelper, IdGenerator } from '../../utils';
import type { ModuleRepository } from '../module';

import ConflictingImplementation from './errors/ConflictingImplementation';
import DuplicateImplementation from './errors/DuplicateImplementation';
import FunctionNotAsync from './errors/FunctionNotAsync';
import InvalidAccessLevel from './errors/InvalidAccessLevel';
import InvalidFilename from './errors/InvalidFilename';
import FileNotLoaded from './errors/FileNotLoaded';
import InvalidModuleExport from './errors/InvalidModuleExport';
import InvalidVersion from './errors/InvalidVersion';
import ReadingSegmentFailed from './errors/ReadingSegmentFailed';

import Segmentation from './models/Segmentation';
import Segment from './models/Segment';
import Module from './models/Module';
import Class from './models/Class';
import Procedure from './models/Procedure';
import Implementation from './models/Implementation';

import SegmentFile from './types/File';

import MemberLocator from './MemberLocator';

// Mirrors the identifier the analysis parser generates for anonymous default exports ($_EXPORT_<start>_<end>).
const GENERATED_IDENTIFIER_PATTERN = /^\$_EXPORT_\d+_\d+$/;
const EXTENSION_PATTERN = /\.js$/;
const ACCESS_LEVELS: string[] = Object.values(AccessLevels);

type MemberProperties =
{
    id: string;
    importKey: string;
    name: string;
    access: string;
    version: string;
    fqn: string;
}

export default class SegmentReader
{
    readonly #segmentsFileManager: FileManager;
    readonly #sourceFileManager: FileManager;
    readonly #memberLocator: MemberLocator;

    readonly #fileHelper = new FileHelper();
    readonly #versionParser = new VersionParser();

    constructor(segmentsFileManager: FileManager, sourceFileManager: FileManager, repository: ModuleRepository)
    {
        this.#segmentsFileManager = segmentsFileManager;
        this.#sourceFileManager = sourceFileManager;
        this.#memberLocator = new MemberLocator(repository);
    }

    async readAll(filenames: string[]): Promise<Segmentation>
    {
        const segments = await Promise.all(filenames.map(filename => this.#read(filename)));

        this.#validateImplementations(segments);

        return new Segmentation(segments);
    }

    #validateImplementations(segments: Segment[]): void
    {
        // An implementation can be part of multiple segments, but it is a single function at runtime.
        // Its name, version and access must therefore be the same in all segments, otherwise the
        // remote module and the workers disagree on how to call it.

        const registered = new Map<string, { segment: Segment, implementation: Implementation }>();

        for (const segment of segments)
        {
            for (const module of segment.getSegmentedModules())
            {
                for (const implementation of module.implementations)
                {
                    const key = `${module.filename}:${implementation.importKey}`;
                    const existing = registered.get(key);

                    if (existing === undefined)
                    {
                        registered.set(key, { segment, implementation });

                        continue;
                    }

                    if (this.#isSameImplementation(existing.implementation, implementation) === false)
                    {
                        throw new ConflictingImplementation(module.filename, implementation.importKey, existing.segment.name, segment.name);
                    }
                }
            }
        }
    }

    #isSameImplementation(implementation: Implementation, other: Implementation): boolean
    {
        return implementation.fqn === other.fqn
            && implementation.version === other.version
            && implementation.access === other.access;
    }

    async #read(filename: string): Promise<Segment>
    {
        try
        {
            const definition = await this.#loadSegmentDefinition(filename);
            const name = this.#extractSegmentName(filename);

            const segment = new Segment(name);

            this.#registerModules(segment, definition);
            this.#registerMembers(segment);

            return segment;
        }
        catch (error: unknown)
        {
            throw new ReadingSegmentFailed(filename, error);
        }
    }

    #extractSegmentName(filename: string): string
    {
        const file = filename.split('/').pop();

        if (file === undefined || file === '')
        {
            throw new InvalidFilename(filename);
        }

        return file.endsWith(Files.JSON)
            ? file.slice(0, -Files.JSON.length)
            : file;
    }

    async #loadSegmentDefinition(filename: string): Promise<SegmentFile>
    {
        try
        {
            // The content of the segment file is located in a different folder than the source files.
            // The segment file manager has access to this location, the source file manager does not.

            const content = await this.#segmentsFileManager.getContent(filename);

            return JSON.parse(content.toString()) as SegmentFile;
        }
        catch (error: unknown)
        {
            const message = error instanceof Error ? error.message : String(error);

            throw new FileNotLoaded(filename, message);
        }
    }

    #registerModules(segment: Segment, definition: SegmentFile): void
    {
        for (const [filename, moduleImports] of Object.entries(definition))
        {
            const module = this.#getOrCreateModule(segment, filename, true);

            module.addImports(moduleImports);
        }
    }

    #getOrCreateModule(segment: Segment, filename: string, segmented: boolean): Module
    {
        const moduleFilename = this.#makeModuleFilename(filename);
        const existingModule = segment.getModule(moduleFilename);

        if (existingModule !== undefined)
        {
            return existingModule;
        }

        const location = this.#fileHelper.extractPath(moduleFilename);
        const module = new Module(moduleFilename, location, {}, segmented);

        segment.setModule(module);

        return module;
    }

    #makeModuleFilename(filename: string): string
    {
        // For index resolution we need to read the source files and check
        // if the given filename is a directory.

        const trimmedFilename = filename.trim();
        const normalizedFilename = this.#sourceFileManager.normalizeLocation(trimmedFilename);

        const fullFilename = this.#sourceFileManager.isDirectory(normalizedFilename)
            ? `${normalizedFilename}/${Files.INDEX}`
            : this.#fileHelper.assureExtension(normalizedFilename);

        if (fullFilename.startsWith('./')) return fullFilename.substring(2);
        if (fullFilename.startsWith('/')) return fullFilename.substring(1);

        return fullFilename;
    }

    #registerMembers(segment: Segment): void
    {
        const idGenerator = new IdGenerator();

        for (const module of segment.modules)
        {
            for (const importKey in module.imports)
            {
                this.#registerModuleMember(segment, module, importKey, idGenerator);
            }
        }
    }

    #registerModuleMember(segment: Segment, module: Module, importKey: string, idGenerator: IdGenerator): void
    {
        const { model, trace } = this.#memberLocator.locate(module.filename, importKey);

        const declaringFilename = trace[trace.length - 1].filename;
        const properties = this.#constructProperties(module, model, importKey, declaringFilename, idGenerator);

        this.#createMember(segment, module, model, properties);

        trace.shift(); // Remove the first entry, as it is the module itself.

        for (const entry of trace)
        {
            const entryModule = this.#getOrCreateModule(segment, entry.filename, false);

            // The import may be configured in the segment file, which must not be overwritten.
            if (entryModule.hasImport(entry.importKey))
            {
                continue;
            }

            entryModule.addImports({ [entry.importKey]: { access: properties.access } });
        }
    }

    #constructProperties(module: Module, model: ESDeclaration, importKey: string, declaringFilename: string, idGenerator: IdGenerator): MemberProperties
    {
        const configuration = module.imports[importKey];

        const id = idGenerator.next();
        const name = configuration.as ?? this.#getDeclarationName(model, declaringFilename);
        const access = configuration.access ?? Defaults.ACCESS_LEVEL;
        const version = configuration.version ?? Defaults.VERSION_NUMBER;
        const fqn = this.#constructFqn(module, name, importKey);

        return { id, importKey, name, access, version, fqn };
    }

    #getDeclarationName(model: ESDeclaration, declaringFilename: string): string
    {
        const identifier = model.identifier!;

        if (GENERATED_IDENTIFIER_PATTERN.test(identifier) === false)
        {
            return identifier;
        }

        // Anonymous declarations get an identifier based on their position in the code,
        // which changes with every edit. The filename of the declaring module is stable.

        const filename = this.#fileHelper.extractFilename(declaringFilename)!;

        return filename.replace(EXTENSION_PATTERN, '');
    }

    #constructFqn(module: Module, name: string, importKey: string): string
    {
        if (this.#isRootModule(module))
        {
            return name;
        }

        if (this.#isIndexModule(module) && this.#isDefaultImport(importKey))
        {
            return module.location;
        }

        return `${module.location}/${name}`;
    }

    #isRootModule(module: Module): boolean
    {
        return module.location === '';
    }

    #isIndexModule(module: Module): boolean
    {
        return this.#fileHelper.extractFilename(module.filename) === Files.INDEX;
    }

    #isDefaultImport(importKey: string): boolean
    {
        return importKey === Keywords.DEFAULT;
    }

    #createMember(segment: Segment, module: Module, model: ESDeclaration, properties: MemberProperties): void
    {
        if (model instanceof ESClass)
        {
            return this.#createClass(segment, module, model, properties);
        }
        
        if (model instanceof ESFunction)
        {
            return this.#createImplementation(segment, module, model, properties);
        }
        
        throw new InvalidModuleExport(module.filename, properties.importKey);
    }

    #createClass(segment: Segment, module: Module, model: ESClass, properties: MemberProperties): void
    {
        const clazz = new Class(properties.id, properties.importKey, properties.fqn, model);

        module.addMember(clazz);

        segment.setClass(clazz);
    }

    #createImplementation(segment: Segment, module: Module, model: ESFunction, properties: MemberProperties): void
    {
        if (model.isAsync === false)
        {
            throw new FunctionNotAsync(module.filename, properties.name);
        }

        // Invalid configurations are detected here, so the error can refer to the segment file.
        // Otherwise they would only be detected when generating the segment and remote modules.

        if (this.#isValidAccessLevel(properties.access) === false)
        {
            throw new InvalidAccessLevel(module.filename, properties.importKey, properties.access);
        }

        if (this.#isValidVersion(properties.version) === false)
        {
            throw new InvalidVersion(module.filename, properties.importKey, properties.version);
        }

        const implementation = new Implementation(properties.id, properties.importKey, properties.fqn, properties.access, properties.version, model);

        this.#createProcedure(segment, module, implementation);
    }

    #isValidAccessLevel(access: string): boolean
    {
        return ACCESS_LEVELS.includes(access);
    }

    #isValidVersion(version: string): boolean
    {
        try
        {
            this.#versionParser.parse(version);

            return true;
        }
        catch
        {
            return false;
        }
    }

    #createProcedure(segment: Segment, module: Module, implementation: Implementation): void
    {
        const procedure = segment.hasProcedure(implementation.fqn)
            ? segment.getProcedure(implementation.fqn) as Procedure
            : new Procedure(implementation.fqn);

        if (procedure.hasImplementation(implementation.version))
        {
            throw new DuplicateImplementation(implementation.fqn, implementation.version);
        }

        procedure.addImplementation(implementation);

        module.addMember(implementation);

        segment.setProcedure(procedure);
    }
}
