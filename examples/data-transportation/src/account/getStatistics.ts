
import type Statistics from './Statistics';

export default async function getStatistics(): Promise<Statistics>
{
    return {
        created: new Date(),
        countries: new Set(['NL', 'BE', 'DE']),
        accountsPerCountry: new Map([['NL', 12], ['BE', 5], ['DE', 3]])
    };
}
