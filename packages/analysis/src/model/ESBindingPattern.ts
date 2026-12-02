
import type ESArrayBinding from './ESArrayBinding';
import type ESIdentifierBinding from './ESIdentifierBinding';
import type ESObjectBinding from './ESObjectBinding';
import type ESRestBinding from './ESRestBinding';

// Everything a value can be bound to. The union is discriminated by 'kind', so consumers
// can switch over it and the compiler reports a binding kind they don't handle.
type ESBindingPattern = ESIdentifierBinding | ESArrayBinding | ESObjectBinding | ESRestBinding;

export type { ESBindingPattern as default };
