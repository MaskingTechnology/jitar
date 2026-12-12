
import type Serialized from '../Serialized';

type SerializedBuffer = Serialized &
{
    base64: string
};

export default SerializedBuffer;
