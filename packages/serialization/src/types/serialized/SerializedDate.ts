
import type Serialized from '../Serialized';

type SerializedDate = Serialized &
{
    // Null for an invalid date, which has no ISO string
    value: string | null
};

export default SerializedDate;
