
import type ESClass from './ESClass';
import type ESExpression from './ESExpression';
import type ESFunction from './ESFunction';

// The value assigned to a variable, field, parameter or binding element.
// Functions (including arrow functions) and classes are kept as models, everything else is opaque code.
type ESInitializer = ESExpression | ESFunction | ESClass;

export type { ESInitializer as default };
