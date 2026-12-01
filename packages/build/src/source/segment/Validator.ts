
import ConflictingImplementation from './errors/ConflictingImplementation';
import ConflictingProcedure from './errors/ConflictingProcedure';

import type Implementation from './models/Implementation';
import type Procedure from './models/Procedure';
import type Segment from './models/Segment';
import type Segmentation from './models/Segmentation';

export default class Validator
{
    validate(segmentation: Segmentation): void
    {
        this.#validateImplementations(segmentation.segments);
        this.#validateProcedures(segmentation.segments);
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

                    if (existing.implementation.isSame(implementation) === false)
                    {
                        throw new ConflictingImplementation(module.filename, implementation.importKey, existing.segment.name, segment.name);
                    }
                }
            }
        }
    }

    #validateProcedures(segments: Segment[]): void
    {
        // At runtime a worker uses the procedure of the first segment containing it, and the gateway routes
        // by fqn only. A procedure in multiple segments must therefore have the same implementations in all
        // of them, otherwise versions placed in separate segments are silently missed or run the wrong one.

        const registered = new Map<string, { segment: Segment, procedure: Procedure }>();

        for (const segment of segments)
        {
            for (const procedure of segment.procedures)
            {
                const existing = registered.get(procedure.fqn);

                if (existing === undefined)
                {
                    registered.set(procedure.fqn, { segment, procedure });

                    continue;
                }

                if (existing.procedure.isSame(procedure) === false)
                {
                    throw new ConflictingProcedure(procedure.fqn, existing.segment.name, segment.name);
                }
            }
        }
    }
}
