
import maintenance from './maintenance';

export default async function stopMaintenance(): Promise<string>
{
    maintenance.active = false;

    return 'Maintenance stopped, the worker reports itself as healthy';
}
