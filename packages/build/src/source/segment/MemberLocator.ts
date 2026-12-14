
import type { ESDeclaration } from '@jitar/analysis';

import { FileHelper } from '../../utils';
import type { Module, ModuleRepository } from '../module';

import CircularExport from './errors/CircularExport';
import MissingModuleExport from './errors/MissingModuleExport';
import ModuleNotFound from './errors/ModuleNotFound';

import type ExportInfo from './types/ExportInfo';
import type ImportInfo from './types/ImportInfo';

type TraceEntry = { filename: string, importKey: string };
type Trace = TraceEntry[];
type LocatedMember = { trace: Trace, model: ESDeclaration};

export default class MemberLocator
{
    readonly #repository: ModuleRepository;

    readonly #fileHelper = new FileHelper();

    constructor(repository: ModuleRepository)
    {
        this.#repository = repository;
    }

    locate(filename: string, importKey: string): LocatedMember
    {
        const trace: Trace = [];
        const model = this.#locate(filename, importKey, trace);

        return { trace, model };
    }

    #locate(filename: string, importKey: string, trace: Trace): ESDeclaration
    {
        if (this.#isTraced(filename, importKey, trace))
        {
            // The member is exported in a loop and never declared.
            throw new CircularExport(filename, importKey);
        }

        trace.push({ filename, importKey });

        const module = this.#getModule(filename);
        const exportInfo = this.#getExportInfo(module, importKey);

        if (exportInfo === undefined)
        {
            throw new MissingModuleExport(module.filename, importKey);
        }

        if (exportInfo.from !== undefined)
        {
            return this.#relocate(module, exportInfo.from, exportInfo.name, trace);
        }

        const member = module.model.getDeclaration(exportInfo.name);

        if (member !== undefined)
        {
            return member;
        }

        // The exported member isn't declared locally, but can be imported from another module.

        const importInfo = this.#getImportInfo(module, exportInfo.name);

        if (importInfo === undefined)
        {
            throw new MissingModuleExport(module.filename, exportInfo.name);
        }

        return this.#relocate(module, importInfo.from, importInfo.name, trace);
    }

    #isTraced(filename: string, importKey: string, trace: Trace): boolean
    {
        return trace.some(entry => entry.filename === filename && entry.importKey === importKey);
    }

    #getModule(filename: string): Module
    {
        const module = this.#repository.get(filename);

        if (module === undefined)
        {
            throw new ModuleNotFound(filename);
        }

        return module;
    }

    #relocate(module: Module, relativeFrom: string, importKey: string, trace: Trace): ESDeclaration
    {
        const callingModulePath = this.#fileHelper.extractPath(module.filename);
        const absoluteFrom = this.#fileHelper.makePathAbsolute(relativeFrom, callingModulePath, '');

        return this.#locate(absoluteFrom, importKey, trace);
    }

    #getExportInfo(module: Module, importKey: string): ExportInfo | undefined
    {
        // The import key is the name the module exports the member as
        const exportItem = module.model.getExport(importKey);
        const exportSpecifier = exportItem?.getSpecifier(importKey);

        if (exportSpecifier?.local === undefined)
        {
            // A namespace export (export * as name) doesn't refer to a single member
            return undefined;
        }

        return { from: exportItem?.from, name: exportSpecifier.local };
    }

    #getImportInfo(module: Module, localName: string): ImportInfo | undefined
    {
        const importItem = module.model.getImport(localName);
        const importSpecifier = importItem?.getSpecifier(localName);

        if (importItem === undefined || importSpecifier?.imported === undefined)
        {
            // A namespace import (import * as name) doesn't refer to a single member
            return undefined;
        }

        return { from: importItem.from, name: importSpecifier.imported };
    }
}
