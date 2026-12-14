
import { ESModule, ESBindingProperty, ESBlock, ESExport, ESExportSpecifier, ESFunction, type ESStatement, type ESBindingElement, type ESBindingPattern } from '@jitar/analysis';
import { AccessLevels } from '@jitar/execution';

import type { SegmentImplementation as Implementation, Module, Segment } from '../../source';

export default class RemoteGenerator
{
    readonly #module: Module;
    readonly #segments: Segment[];

    constructor(module: Module, segments: Segment[])
    {
        this.#module = module;
        this.#segments = segments;
    }

    generate(): string
    {
        const statements: ESStatement[] = [];
        const implementations = this.#getImplementations();

        for (const implementation of implementations)
        {
            const declarations = implementation.access === AccessLevels.PRIVATE
                ? this.#createPrivate(implementation)
                : this.#createPublic(implementation);
            
            statements.push(...declarations);
        }

        const model = new ESModule(statements);

        return model.toString();
    }

    #getImplementations(): Implementation[]
    {
        const segmentModules = this.#segments.map(segment => segment.getModule(this.#module.filename));
        const implementations = segmentModules.flatMap(segmentModule => segmentModule!.implementations);

        // An implementation can be part of multiple segments, but may only be exported once.
        // The segment reader guarantees that it has the same configuration in all segments.

        const unique = new Map<string, Implementation>();

        for (const implementation of implementations)
        {
            unique.set(implementation.importKey, implementation);
        }

        return [...unique.values()];
    }

    #createPrivate(implementation: Implementation): ESStatement[]
    {
        // Private procedures are not accessible from the outside.
        // Therefore we need to throw an error when they are called.

        const fqn = implementation.fqn;
        const version = implementation.version;
        const code = `throw new ProcedureNotAccessible('${fqn}','${version}');`;

        return [
            this.#createExport(implementation),
            this.#createFunction(implementation, code)
        ];
    }

    #createPublic(implementation: Implementation): ESStatement[]
    {
        // Public procedures are accessible from the outside.
        // Therefore we need to create a remote implementation.

        const fqn = implementation.fqn;
        const version = implementation.version;
        const args = this.#createArguments(implementation.model.parameters);
        const code = `return __run('${fqn}','${version}',{${args}},this);`;

        return [
            this.#createExport(implementation),
            this.#createFunction(implementation, code)
        ];
    }

    #createExport(implementation: Implementation): ESExport
    {
        // The implementation must be exported under the same name as the original module exports it.

        const identifier = implementation.model.identifier!;
        const specifier = new ESExportSpecifier('named', identifier, implementation.importKey);

        return new ESExport([specifier], undefined);
    }

    #createFunction(implementation: Implementation, code: string): ESFunction
    {
        const identifier = implementation.model.identifier;
        const parameters = implementation.model.parameters;
        const body = new ESBlock(`{${code}}`);
        const isAsync = implementation.model.isAsync;

        return new ESFunction(identifier, parameters, body, isAsync);
    }

    #createArguments(parameters: ESBindingElement[]): string
    {
        const result = parameters.flatMap(parameter => this.#extractArguments(parameter.binding));

        return result.join(',');
    }

    #extractArguments(binding: ESBindingPattern, key?: string): string[]
    {
        // Destructured parameters are passed as separate named arguments,
        // the runtime puts them back together using the parameter description of the segment.

        switch (binding.kind)
        {
            case 'identifier':
                // A property is identified by its key, its value can be bound to a renamed variable (e.g. { name: label })
                return [this.#createNamedArgument(key ?? binding.identifier, binding.identifier)];

            case 'rest':
                // The runtime identifies rest parameters by their name including the spread operator
                return [this.#createNamedArgument(binding.toString(), binding.argument.toString())];

            case 'array':
                return binding.elements.flatMap(element => this.#extractArguments(element.binding));

            case 'object':
                return binding.properties.flatMap(property => property instanceof ESBindingProperty
                    ? this.#extractArguments(property.value.binding, property.key)
                    : this.#extractArguments(property));
        }
    }

    #createNamedArgument(key: string, value: string): string
    {
        return `'${key}':${value}`;
    }
}
