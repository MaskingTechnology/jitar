
import SerializationContext from '../../../src/SerializationContext';

// The context of a top-level call. It's immutable (entering a value creates a new one), so it can be shared.
export const CONTEXTS =
{
    ROOT: new SerializationContext()
};
