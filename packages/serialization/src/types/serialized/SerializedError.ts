
import Serialized from '../Serialized';

type SerializedError = Serialized &
{
    type: string;
    stack?: string;
    message: string;
    cause?: unknown;
    errors?: unknown[];
};

export default SerializedError;
