
import { ESModule, type ESFunction, ESBindingIdentifier, ESBindingProperty, ESImport, ESImportSpecifier, ESVariable, ESExport, ESExportSpecifier, ESExpression, type ESBindingElement, type ESBindingPattern, type ESObjectBindingPattern } from '@jitar/analysis';
import { VersionParser } from '@jitar/execution';

import type { Segment, SegmentMember } from '../../source';
import { FileHelper } from '../../utils';

const JITAR_MODULE = 'jitar';
const JITAR_IMPORTS = ['Segment', 'Class', 'Procedure', 'Implementation', 'Version', 'NamedParameter', 'ArrayParameter', 'ObjectParameter'];

export default class Generator
{
    readonly #segment: Segment;
    readonly #scope: string | undefined;

    readonly #fileHelper = new FileHelper();
    readonly #versionParser = new VersionParser();

    constructor(segment: Segment, scope?: string)
    {
        // With a scope the implementations are imported from the scoped modules (e.g. file.scope.js),
        // without a scope everything is imported from the original module.

        this.#segment = segment;
        this.#scope = scope;
    }

    generate(): string
    {
        const imports = this.#createImports();
        const exported = this.#createExport();
        const declaration = this.#createDeclaration();
        
        const model = new ESModule([...imports, exported, declaration]);

        return model.toString();
    }

    #createImports(): ESImport[]
    {
        const runtimeImport = this.#createRuntimeImport();
        const moduleImports = this.#createModuleImports();

        return [runtimeImport, ...moduleImports];
    }

    #createRuntimeImport(): ESImport
    {
        const specifiers = JITAR_IMPORTS.map(name => new ESImportSpecifier('named', name, name));

        return new ESImport(specifiers, JITAR_MODULE);
    }

    #createModuleImports(): ESImport[]
    {
        const modules = this.#segment.getSegmentedModules();

        const imports: ESImport[] = [];

        for (const module of modules)
        {
            const segmentedFrom = this.#createSegmentedFrom(module.filename);

            if (module.members.length === 0)
            {
                const model = new ESImport([], segmentedFrom);

                imports.push(model);
                
                continue;
            }

            const classes = module.classes;
            const implementations = module.implementations;

            if (classes.length > 0)
            {
                const commonFrom = `./${module.filename}`;
                
                const model = this.#createModuleImport(classes, commonFrom);

                imports.push(model);
            }
            
            if (implementations.length > 0)
            {
                const model = this.#createModuleImport(implementations, segmentedFrom);

                imports.push(model);
            }
        }

        return imports;
    }

    #createSegmentedFrom(filename: string): string
    {
        const segmentedFilename = this.#scope !== undefined
            ? this.#fileHelper.addSubExtension(filename, this.#scope)
            : filename;

        return `./${segmentedFilename}`;
    }

    #createModuleImport(segmentMembers: SegmentMember[], from: string): ESImport
    {
        // Members are imported under their id, so members with the same name from different modules don't collide
        const specifiers = segmentMembers.map(member => new ESImportSpecifier('named', member.importKey, member.id));

        return new ESImport(specifiers, from);
    }

    #createExport(): ESExport
    {
        const specifier = new ESExportSpecifier('named', 'segment', 'default');

        return new ESExport([specifier], undefined);
    }

    #createDeclaration(): ESVariable
    {
        const lines: string[] = [];

        const segmentName = this.#segment.name;
        const classes = this.#segment.classes;
        const procedures = this.#segment.procedures;

        lines.push(`new Segment("${segmentName}")`);

        for (const clazz of classes)
        {
            lines.push(`\t.addClass(new Class("${clazz.fqn}", ${clazz.id}))`);
        }

        for (const procedure of procedures)
        {
            lines.push(`\t.addProcedure(new Procedure("${procedure.fqn}")`);

            for (const implementation of procedure.implementations)
            {
                const version = this.#createVersionCode(implementation.version);
                const parameters = this.#createParametersCode(implementation.model);

                lines.push(`\t\t.addImplementation(new Implementation(${version}, "${implementation.access}", ${parameters}, ${implementation.id}))`);
            }

            lines.push('\t)');
        }

        const code = lines.join('\n');

        const initializer = new ESExpression(code);
        const binding = new ESBindingIdentifier('segment');

        return new ESVariable('const', binding, initializer);
    }

    #createVersionCode(versionString: string): string
    {
        const version = this.#versionParser.parse(versionString);

        return `new Version(${version.major}, ${version.minor}, ${version.patch})`;
    }

    #createParametersCode(model: ESFunction): string
    {
        const result = this.#extractParameters(model.parameters);

        return `[${result.join(', ')}]`;
    }

    #extractParameters(elements: ESBindingElement[]): string[]
    {
        // Parameters and array elements are identified by their position.

        return elements.map(element => this.#createParameter(element.binding, undefined, element.initializer !== undefined));
    }

    #extractProperties(properties: ESObjectBindingPattern['properties']): string[]
    {
        // Object properties are identified by their key, not by the variable their value is bound to (e.g. { name: label }).

        return properties.map(property => property instanceof ESBindingProperty
            ? this.#createParameter(property.value.binding, property.key, property.value.initializer !== undefined)
            : this.#createParameter(property, undefined, false));
    }

    #createParameter(binding: ESBindingPattern, key: string | undefined, isOptional: boolean): string
    {
        switch (binding.kind)
        {
            case 'identifier':
                return this.#createNamedParameter(key ?? binding.identifier, isOptional);

            case 'rest':
                // The runtime identifies rest parameters by their name including the spread operator
                return this.#createNamedParameter(binding.toString(), false);

            case 'array':
                return this.#createDestructuredParameter('ArrayParameter', this.#extractParameters(binding.elements), key, isOptional);

            case 'object':
                return this.#createDestructuredParameter('ObjectParameter', this.#extractProperties(binding.properties), key, isOptional);
        }
    }

    #createNamedParameter(name: string, isOptional: boolean): string
    {
        return `new NamedParameter("${name}", ${isOptional})`;
    }

    #createDestructuredParameter(type: string, members: string[], key: string | undefined, isOptional: boolean): string
    {
        // A nested destructured property needs its key as name, so the runtime places its value under that key
        const naming = key !== undefined ? `, "${key}", ${isOptional}` : '';

        return `new ${type}([${members.join(', ')}]${naming})`;
    }
}
