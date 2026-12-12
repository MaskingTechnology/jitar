
import type Resolvable from '../Resolvable';
import type Serialized from '../Serialized';

type SerializedClass = Serialized & Resolvable &
{
    args: Record<string, unknown>,
    fields: Record<string, unknown>
}

export default SerializedClass;
