
import type ESArrayBindingPattern from './ESArrayBindingPattern';
import type ESBindingIdentifier from './ESBindingIdentifier';
import type ESBindingRest from './ESBindingRest';
import type ESObjectBindingPattern from './ESObjectBindingPattern';

// Everything a value can be bound to. The union is discriminated by 'kind', so consumers
// can switch over it and the compiler reports a binding kind they don't handle.
type ESBindingPattern = ESBindingIdentifier | ESArrayBindingPattern | ESObjectBindingPattern | ESBindingRest;

export type { ESBindingPattern as default };
