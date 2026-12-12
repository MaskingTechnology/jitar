
import { ESExport, ESExportSpecifier, ESImport, ESImportSpecifier, type ESModule } from '@jitar/analysis';

import { Keywords } from '../../definitions';
import type { Module, Segmentation, Segment, ResourcesList } from '../../source';
import { FileHelper } from '../../utils';

import RewriteItemNotFound from './errors/RewriteItemNotFound';
import SegmentedNamespaceNotSupported from './errors/SegmentedNamespaceNotSupported';

type ModuleImportKeys = { segmentKeys: string[], remoteKeys: string[], commonKeys: string[] };
type Specifier = ESImportSpecifier | ESExportSpecifier;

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
        if (item.specifiers.length === 0)
        {
            return [this.#rewriteToCommon(targetModuleFilename, item, [])];
        }

        if (this.#hasNamespaceSpecifier(item))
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

    #hasNamespaceSpecifier(item: ESImport | ESExport): boolean
    {
        const specifiers: Specifier[] = item.specifiers;

        return specifiers.some(specifier => specifier.kind === 'namespace');
    }

    #isReExportAll(item: ESImport | ESExport): boolean
    {
        // export * from 'module'
        return item instanceof ESExport
            && item.specifiers.length === 1
            && item.specifiers[0].kind === 'namespace'
            && item.specifiers[0].exported === undefined;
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

        const remoteSpecifiers = exportedRemoteKeys.map(key => new ESExportSpecifier('named', key, key));
        const remoteFrom = this.#rewriteApplicationFrom(targetModuleFilename, 'remote');
        const remoteExport = new ESExport(remoteSpecifiers, remoteFrom) as T;

        return [clone, remoteExport];
    }

    #getModuleImplementationImportKeys(targetModuleFilename: string, item: ESImport | ESExport): ModuleImportKeys
    {
        const moduleSegmentKeys = this.#getSegmentImplementationImportKeys(targetModuleFilename, this.#segment);
        const moduleRemoteKeys = this.#getRemoteImplementationImportKeys(targetModuleFilename, moduleSegmentKeys);

        const itemKeys = this.#getItemKeys(item);

        const segmentKeys = itemKeys.filter(key => moduleSegmentKeys.includes(key));
        const remoteKeys = itemKeys.filter(key => moduleRemoteKeys.includes(key));
        const commonKeys = itemKeys.filter(key => segmentKeys.includes(key) === false && remoteKeys.includes(key) === false);

        return { segmentKeys, remoteKeys, commonKeys };
    }

    #getItemKeys(item: ESImport | ESExport): string[]
    {
        const specifiers: Specifier[] = item.specifiers;

        return specifiers
            .map(specifier => this.#getImportKey(specifier))
            .filter(key => key !== undefined);
    }

    #getImportKey(specifier: Specifier): string | undefined
    {
        // The import key is the name of the member in the target module. For an import that's the imported name,
        // for a re-export the local name. Namespace specifiers refer to all members, so they have no key.

        return specifier instanceof ESImportSpecifier
            ? specifier.imported
            : specifier.local;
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

    #rewriteToSegment<T extends (ESImport | ESExport)>(targetModuleFilename: string, item: T, keys: string[]): T
    {
        const from = this.#rewriteApplicationFrom(targetModuleFilename, this.#segment?.name);

        return this.#cloneWithSpecifiers(item, from, keys);
    }

    #rewriteToRemote<T extends (ESImport | ESExport)>(targetModuleFilename: string, item: T, keys: string[]): T
    {
        const from = this.#rewriteApplicationFrom(targetModuleFilename, 'remote');

        return this.#cloneWithSpecifiers(item, from, keys);
    }

    #rewriteToCommon<T extends (ESImport | ESExport)>(targetModuleFilename: string, item: T, keys: string[]): T
    {
        const from = this.#rewriteApplicationFrom(targetModuleFilename);

        return this.#cloneWithSpecifiers(item, from, keys);
    }

    #cloneWithSpecifiers<T extends (ESImport | ESExport)>(item: T, from: string, keys: string[]): T
    {
        const clone = item.clone() as T;
        clone.from = from;

        if (clone instanceof ESImport)
        {
            clone.specifiers = this.#filterSpecifiers(clone.specifiers, keys);
        }
        else
        {
            clone.specifiers = this.#filterSpecifiers(clone.specifiers, keys);
        }

        return clone;
    }

    #filterSpecifiers<S extends Specifier>(specifiers: S[], keys: string[]): S[]
    {
        return specifiers.filter(specifier =>
        {
            const key = this.#getImportKey(specifier);

            return key !== undefined && keys.includes(key);
        });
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
