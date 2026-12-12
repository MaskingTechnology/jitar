
import type Serialized from '../Serialized';

type SerializedObject = Serialized &
{
    entries: Record<string, unknown>
};

export default SerializedObject;
