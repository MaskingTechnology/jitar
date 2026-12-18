
import getReport from './getReport';

export default async function exportReport(year: number): Promise<string>
{
    // Errors aren't caught here, so they're passed to the caller. The status code
    // stays the same, also when getReport runs on another worker.
    const report = await getReport(year);

    // export report to data warehouse

    return `Exported: ${report}`;
}
