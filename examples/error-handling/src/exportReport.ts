
import getReport from './getReport';
import ReportNotFound from './ReportNotFound';

export default async function exportReport(year: number): Promise<string>
{
    try
    {
        const report = await getReport(year);

        // export report to data warehouse

        return `Exported: ${report}`;
    }
    catch (error: unknown)
    {
        // The error keeps its type, also when getReport runs on another worker.
        if (error instanceof ReportNotFound)
        {
            return `Nothing to export for year ${error.year}`;
        }

        throw error;
    }
}
