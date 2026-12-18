
import getStatistics from '../account/getStatistics';

export default async function showStatistics(): Promise<string>
{
    const statistics = await getStatistics();

    // Built-in types like Date, Set and Map keep their type when they're transported.

    const isDate = statistics.created instanceof Date;
    const isSet = statistics.countries instanceof Set;
    const isMap = statistics.accountsPerCountry instanceof Map;

    return `Date: ${isDate}, Set: ${isSet} (${statistics.countries.size} countries), Map: ${isMap} (NL has ${statistics.accountsPerCountry.get('NL')} accounts)`;
}
