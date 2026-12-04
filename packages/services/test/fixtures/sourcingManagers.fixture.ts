
import { LocalSourcingManager } from '@jitar/sourcing';

// Only used as module importer for the execution and health managers, it never reads a file in the tests
export const sourcingManager = new LocalSourcingManager('./');
