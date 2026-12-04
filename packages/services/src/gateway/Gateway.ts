
import type RunnerService from '../RunnerService';
import type { State } from '../common/definitions/States';
import type Worker from '../worker/Worker';

interface Gateway extends RunnerService
{
    addWorker(worker: Worker): Promise<string>;

    reportWorker(id: string, state: State, trustKey?: string): Promise<void>;

    removeWorker(id: string, trustKey?: string): Promise<void>;
}

export default Gateway;
