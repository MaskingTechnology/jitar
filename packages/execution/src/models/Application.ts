
import type Class from './Class';
import type Procedure from './Procedure';
import type Segment from './Segment';

export default class Application
{
    readonly #segments = new Map<string, Segment>();

    addSegment(segment: Segment): void
    {
        // A segment with the same id replaces the earlier one, so loading the same segment twice is harmless
        this.#segments.set(segment.id, segment);
    }

    clearSegments(): void
    {
        this.#segments.clear();
    }

    getClassNames(): string[]
    {
        const names = new Set<string>();

        for (const segment of this.#segments.values())
        {
            const classes = segment.getClasses();

            classes.forEach(clazz => names.add(clazz.fqn));
        }

        return [...names.values()];
    }

    hasClass(fqn: string): boolean
    {
        return this.getClass(fqn) !== undefined;
    }

    getClass(fqn: string): Class | undefined
    {
        for (const segment of this.#segments.values())
        {
            if (segment.hasClass(fqn))
            {
                return segment.getClass(fqn);
            }
        }

        return undefined;
    }

    getClassByImplementation(implementation: Function): Class | undefined
    {
        for (const segment of this.#segments.values())
        {
            const clazz = segment.getClassByImplementation(implementation);

            if (clazz !== undefined)
            {
                return clazz;
            }
        }

        return undefined;
    }

    getExposedProcedureNames(): string[]
    {
        const names = new Set<string>();

        for (const segment of this.#segments.values())
        {
            const procedures = segment.getExposedProcedures();

            procedures.forEach(procedure => names.add(procedure.fqn));
        }

        return [...names.values()];
    }

    hasExposedProcedure(fqn: string): boolean
    {
        // Checks all segments, because the procedure can be exposed in another segment than the first one containing it
        for (const segment of this.#segments.values())
        {
            const procedure = segment.getProcedure(fqn);

            if (procedure !== undefined && (procedure.public || procedure.protected))
            {
                return true;
            }
        }

        return false;
    }

    getProcedure(fqn: string): Procedure | undefined
    {
        for (const segment of this.#segments.values())
        {
            if (segment.hasProcedure(fqn))
            {
                return segment.getProcedure(fqn);
            }
        }

        return undefined;
    }
}
