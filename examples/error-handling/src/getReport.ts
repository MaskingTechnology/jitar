
import { BadRequest } from 'jitar';

import ReportNotFound from './ReportNotFound';

const reports = new Map<number, string>([
    [2024, 'Sales report of 2024'],
    [2025, 'Sales report of 2025']
]);

export default async function getReport(year: number): Promise<string>
{
    if (Number.isInteger(year) === false)
    {
        // Jitar's errors can also be thrown directly. They don't
        // have to be added to a segment.
        throw new BadRequest('The year must be a whole number');
    }

    const report = reports.get(year);

    if (report === undefined)
    {
        throw new ReportNotFound(year);
    }

    return report;
}
