
import type Serialized from '../Serialized';

type SerializedBigInt = Serialized &
{
    value: string
};

export default SerializedBigInt;
