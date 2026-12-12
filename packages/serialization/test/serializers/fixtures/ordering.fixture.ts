
import ValueSerializer from '../../../src/ValueSerializer';

type Ordered = { order: number };

// Records when the deserialization of a value starts and ends. It waits for a timer in between,
// so values that are deserialized in parallel start before the first one ends.
class RecordingSerializer extends ValueSerializer
{
    readonly events: string[] = [];

    canSerialize(value: unknown): boolean { return false; }

    canDeserialize(value: unknown): boolean
    {
        return value instanceof Object
            && typeof (value as Ordered).order === 'number';
    }

    async serialize(value: unknown): Promise<unknown> { return value; }

    async deserialize(value: Ordered): Promise<number>
    {
        this.events.push(`start ${value.order}`);

        await new Promise(resolve => setTimeout(resolve, 0));

        this.events.push(`end ${value.order}`);

        return value.order;
    }

    clear(): void
    {
        this.events.length = 0;
    }
}

const recorder = new RecordingSerializer();

const first = { order: 1 };
const second = { order: 2 };

const serializedArray = [first, second];
const serializedSet = { serialized: true, name: 'Set', values: [first, second] };
const serializedAggregateError = { serialized: true, name: 'Error', type: 'AggregateError', message: 'aggregate', cause: undefined, errors: [first, second] };
const serializedClass = { serialized: true, name: 'class', key: 'Constructed', args: { '0': first, '1': second }, fields: {} };

// The second value only starts after the first has ended
const sequentialEvents = ['start 1', 'end 1', 'start 2', 'end 2'];

export const ORDERING =
{
    RECORDER: recorder,
    ARRAY_SERIALIZED: serializedArray,
    SET_SERIALIZED: serializedSet,
    AGGREGATE_ERROR_SERIALIZED: serializedAggregateError,
    CLASS_SERIALIZED: serializedClass,
    SEQUENTIAL_EVENTS: sequentialEvents
};
