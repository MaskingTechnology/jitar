
import { SourcingManager } from '../../src';

// Sourcing manager with injectable sub-managers, to test the shared
// behavior of the abstract base class.

export default class TestSourcingManager extends SourcingManager
{
    // eslint-disable-next-line no-unused-vars
    fork(location: string): TestSourcingManager
    {
        return this;
    }
}
