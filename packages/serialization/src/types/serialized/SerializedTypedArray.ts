
import type Serialized from '../Serialized';

type SerializedTypedArray = Serialized &
{
    type: string;
    base64: string
}

export default SerializedTypedArray;
