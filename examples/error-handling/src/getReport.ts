
import ReportNotFound from './ReportNotFound';

const reports = new Map<number, string>([
    [2024, 'Sales report of 2024'],
    [2025, 'Sales report of 2025']
]);

export default async function getReport(year: number): Promise<string>
{
    const report = reports.get(year);

    if (report === undefined)
    {
        throw new ReportNotFound(year);
    }

    return report;
}
