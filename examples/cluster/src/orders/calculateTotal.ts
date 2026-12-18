
import getProduct from '../catalog/getProduct';

export default async function calculateTotal(productId: string, quantity: number): Promise<number>
{
    // In the cluster this procedure is called remotely (through the gateway)
    // because it's placed in another segment.
    const product = await getProduct(productId);

    return product.price * quantity;
}
