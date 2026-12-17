
import { audit } from './audit';
import { price } from './product';

export async function order(): Promise<string>
{
    await audit();

    return price();
}
