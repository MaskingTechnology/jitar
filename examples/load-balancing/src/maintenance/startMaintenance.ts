
import maintenance from './maintenance';

export default async function startMaintenance(): Promise<string>
{
    maintenance.active = true;

    return 'Maintenance started, the worker reports itself as unhealthy';
}
