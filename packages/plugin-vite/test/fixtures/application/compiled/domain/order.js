
import { audit } from './audit.js';
import { price } from './product.js';

export async function order()
{
    await audit();

    return price();
}
