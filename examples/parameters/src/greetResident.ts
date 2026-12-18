
import type Resident from './Resident';

// Destructuring can be nested. The variables of all levels are still
// provided by their own name, so their names must be unique.

export default async function greetResident({ name, address: { street, city = 'Rome' } }: Resident): Promise<string>
{
    return `Hello ${name} from ${street} in ${city}!`;
}
