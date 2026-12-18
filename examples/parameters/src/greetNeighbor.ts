
import type Address from './Address';

// The variables of a destructured object parameter are separate
// parameters for Jitar, so they're provided by their own name.

export default async function greetNeighbor({ street, city = 'Rome' }: Address): Promise<string>
{
    return `Hello neighbor from ${street} in ${city}!`;
}
