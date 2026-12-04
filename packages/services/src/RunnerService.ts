
import type { Runner } from '@jitar/execution';

import type Service from './Service';

interface RunnerService extends Runner, Service
{
    get trustKey(): string | undefined;
    
    getProcedureNames(): string[];

    hasProcedure(name: string): boolean;
}

export default RunnerService;
