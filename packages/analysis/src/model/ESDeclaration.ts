
import type ESClass from './ESClass';
import type ESFunction from './ESFunction';
import type ESVariable from './ESVariable';

// A statement that declares names in the module scope. Functions and classes are only declarations
// when they are named statements of a module; as initializers (including arrow functions) they are expressions.
type ESDeclaration = ESVariable | ESFunction | ESClass;

export type { ESDeclaration as default };
