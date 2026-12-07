
import type Serialized from '../Serialized';
import type SerializedClass from './SerializedClass';

type SerializedError = Serialized &
{
    type: string;
    stack?: string;
    message: string;
    cause?: unknown;
    errors?: unknown[];
    instance?: SerializedClass;
};

export default SerializedError;
