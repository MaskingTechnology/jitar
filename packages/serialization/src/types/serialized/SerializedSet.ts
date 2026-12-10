
import type Serialized from '../Serialized';

type SerializedSet = Serialized &
{
    values: unknown[]
}

export default SerializedSet;
