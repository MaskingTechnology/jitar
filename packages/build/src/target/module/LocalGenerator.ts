
import { ESExport, ESModuleMember, type ESImport, type ESModule } from '@jitar/analysis';

import { Keywords, Values } from '../../definitions';
import type { Module, Segmentation, Segment, ResourcesList } from '../../source';
import { FileHelper } from '../../utils';

import RewriteItemNotFound from './errors/RewriteItemNotFound';
import SegmentedNamespaceNotSupported from './errors/SegmentedNamespaceNotSupported';

type ModuleImportKeys = { segmentKeys: string[], remoteKeys: string[], commonKeys: string[] };

export default class LocalGenerator
{
    readonly #module: Module;
    readonly #resources: ResourcesList;
    readonly #segmentation: Segmentation;
    readonly #segment: Segment | undefined;

    readonly #fileHelper = new FileHelper();

    constructor(module: Module, resources: ResourcesList, segmentation: Segmentation, segment?: Segment)
    {
        this.#module = module;
        this.#resources = resources;
        this.#segmentation = segmentation;
        this.#segment = segment;
    }

    generate(): string
    {
        const model = this.#module.model.clone();

        this.#rewriteItems(model, model.imports);
        this.#rewriteItems(model, model.exports);

        return model.toString();
    }

    #rewriteItems<T extends (ESImport | ESExport)>(model: ESModule, items: T[]): void
    {
        for (const item of items)
        {
            const rewritten = this.#rewriteItem(item);

            if (rewritten.length === 0)
            {
                continue;
            }

            const index = model.statements.indexOf(item);

            if (index === -1)
            {
                throw new RewriteItemNotFound(item.toString());
            }

            model.statements.splice(index, 1, ...rewritten);
        }
    }

    #rewriteItem<T extends (ESImport | ESExport)>(item: T): T[]
    {
        if (this.#skipRewrite(item)) return [];

        const targetModuleFilename = this.#getTargetModuleFilename(item);

        if (this.#resources.isResourceModule(targetModuleFilename))
        {
            return this.#rewriteToResource(item, targetModuleFilename,);
        }

        return this.#rewriteToApplication(item, targetModuleFilename);
    }

    #skipRewrite<T extends (ESImport | ESExport)>(item: T): boolean
    {
        return item.from === undefined || this.#isRuntimeModule(item);
    }

    #isRuntimeModule<T extends (ESImport | ESExport)>(item: T): boolean
    {
        return this.#fileHelper.isApplicationModule(item.from!) === false;
    }

    #getTargetModuleFilename<T extends (ESImport | ESExport)>(item: T): string
    {
        const from = item.from!;
        const callingModulePath = this.#fileHelper.extractPath(this.#module.filename);
        
        return this.#fileHelper.makePathAbsolute(from, callingModulePath, '');
    }

    #rewriteToResource<T extends (ESImport | ESExport)>(item: T, targetModuleFilename: string): T[]
    {
        // Rewrite to dynamic import?
        const clone = item.clone() as T;
        clone.from = this.#rewriteApplicationFrom(targetModuleFilename);

        return [clone];
    }

    #rewriteToApplication<T extends (ESImport | ESExport)>(item: T, targetModuleFilename: string): T[]
    {
        if (item.members.length === 0)
        {
            return [this.#rewriteToCommon(targetModuleFilename, item, [])];
        }

        if (this.#hasNamespaceMember(item))
        {
            return this.#rewriteNamespace(item, targetModuleFilename);
        }

        const { segmentKeys, remoteKeys, commonKeys } = this.#getModuleImplementationImportKeys(targetModuleFilename, item);

        const rewrites: T[] = [];

        if (segmentKeys.length > 0)
        {
            rewrites.push(this.#rewriteToSegment(targetModuleFilename, item, segmentKeys));
        }

        if (remoteKeys.length > 0)
        {
            rewrites.push(this.#rewriteToRemote(targetModuleFilename, item, remoteKeys));
        }

        if (commonKeys.length > 0)
        {
            rewrites.push(this.#rewriteToCommon(targetModuleFilename, item, commonKeys));
        }

        return rewrites;
    }

    #hasNamespaceMember(item: ESImport | ESExport): boolean
    {
        return item.members.some(member => member.identifier === Values.ASTERISK);
    }

    #isReExportAll(item: ESImport | ESExport): boolean
    {
        return item instanceof ESExport
            && item.members.length === 1
            && item.members[0].identifier === Values.ASTERISK
            && item.members[0].alias === undefined;
    }

    #rewriteNamespace<T extends (ESImport | ESExport)>(item: T, targetModuleFilename: string): T[]
    {
        // A namespace contains all members of a module, so it can't be split over the segment,
        // remote and common modules. The segment module contains the full module code, so it
        // can be used when it holds all segmented implementations of the target module.

        const segmentKeys = this.#getSegmentImplementationImportKeys(targetModuleFilename, this.#segment);
        const remoteKeys = this.#getRemoteImplementationImportKeys(targetModuleFilename, segmentKeys);

        const scope = segmentKeys.length > 0 ? this.#segment?.name : undefined;

        const clone = item.clone() as T;
        clone.from = this.#rewriteApplicationFrom(targetModuleFilename, scope);

        if (remoteKeys.length === 0)
        {
            return [clone];
        }

        if (this.#isReExportAll(item) === false)
        {
            throw new SegmentedNamespaceNotSupported(this.#module.filename, targetModuleFilename);
        }

        // Explicit re-exports take precedence over the re-export of all members, so the remote
        // implementations replace the local ones. The default export isn't part of a re-export
        // of all members, so it must not be added.

        const exportedRemoteKeys = remoteKeys.filter(key => key !== Keywords.DEFAULT);

        if (exportedRemoteKeys.length === 0)
        {
            return [clone];
        }

        const remoteMembers = exportedRemoteKeys.map(key => new ESModuleMember(key));
        const remoteFrom = this.#rewriteApplicationFrom(targetModuleFilename, 'remote');
        const remoteExport = new ESExport(remoteMembers, remoteFrom) as T;

        return [clone, remoteExport];
    }

    #getModuleImplementationImportKeys(targetModuleFilename: string, item: ESImport | ESExport): ModuleImportKeys
    {
        const moduleSegmentKeys = this.#getSegmentImplementationImportKeys(targetModuleFilename, this.#segment);
        const moduleRemoteKeys = this.#getRemoteImplementationImportKeys(targetModuleFilename, moduleSegmentKeys);

        const segmentKeys = this.#filterMemberKeys(item, moduleSegmentKeys);
        const remoteKeys = this.#filterMemberKeys(item, moduleRemoteKeys);
        const commonKeys = this.#extractUnsegmentedImportKeys(item, [...segmentKeys, ...remoteKeys]);

        return { segmentKeys, remoteKeys, commonKeys };
    }

    #getSegmentImplementationImportKeys(targetModuleFilename: string, segment?: Segment): string[]
    {
        if (segment === undefined)
        {
            return [];
        }

        const module = segment.getModule(targetModuleFilename);

        if (module === undefined)
        {
            return [];
        }
        
        const keys = Object.keys(module.imports);

        return keys.filter(key => module.importsImplementation(key));
    }

    #getRemoteImplementationImportKeys(targetModuleFilename: string, segmentKeys: string[]): string[]
    {
        const segments = this.#segmentation.getSegments(targetModuleFilename).filter(segment => segment !== this.#segment);
        const importKeys = segments.flatMap(segment => this.#getSegmentImplementationImportKeys(targetModuleFilename, segment));
        const uniqueKeys = [...new Set(importKeys)];

        return uniqueKeys.filter(key => segmentKeys.includes(key) === false);
    }

    #filterMemberKeys(item: ESImport | ESExport, keys: string[]): string[]
    {
        return item.members
            .filter(member => keys.includes(member.identifier))
            .map(member => member.identifier);
    }

    #extractUnsegmentedImportKeys(item: ESImport | ESExport, segmentedKeys: string[]): string[]
    {
        return item.members
            .filter(member => segmentedKeys.includes(member.identifier) === false)
            .map(member => member.identifier);
    }

    #rewriteToSegment<T extends (ESImport | ESExport)>(targetModuleFilename: string, item: ESImport | ESExport, keys: string[]): T
    {
        const clone = item.clone() as T;
        clone.from = this.#rewriteApplicationFrom(targetModuleFilename, this.#segment?.name);
        clone.members = this.#filterMembers(item.members, keys);

        return clone;
    }

    #rewriteToRemote<T extends (ESImport | ESExport)>(targetModuleFilename: string, item: ESImport | ESExport, keys: string[]): T
    {
        const clone = item.clone() as T;
        clone.from = this.#rewriteApplicationFrom(targetModuleFilename, 'remote');
        clone.members = this.#filterMembers(item.members, keys);

        return clone;
    }

    #rewriteToCommon<T extends (ESImport | ESExport)>(targetModuleFilename: string, item: ESImport | ESExport, keys: string[]): T
    {
        const clone = item.clone() as T;
        clone.from = this.#rewriteApplicationFrom(targetModuleFilename);
        clone.members = this.#filterMembers(item.members, keys);

        return clone;
    }

    #filterMembers(members: ESModuleMember[], keys: string[]): ESModuleMember[]
    {
        const filtered = [];
        
        for (const key of keys)
        {
            const member = members.find(member => member.identifier === key);

            if (member === undefined)
            {
                continue;
            }

            filtered.push(member);
        }

        return filtered;
    }

    #rewriteApplicationFrom(filename: string, scope?: string): string
    {
        const callingModulePath = this.#fileHelper.extractPath(this.#module.filename);
        const relativeFilename = this.#fileHelper.makePathRelative(filename, callingModulePath);

        return scope !== undefined
            ? this.#fileHelper.addSubExtension(relativeFilename, scope)
            : relativeFilename;
    }
}
