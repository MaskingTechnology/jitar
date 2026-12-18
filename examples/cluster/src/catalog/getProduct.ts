
import type Product from './Product';
import ProductNotFound from './ProductNotFound';
import products from './products';

export default async function getProduct(id: string): Promise<Product>
{
    const product = products.find(product => product.id === id);

    if (product === undefined)
    {
        throw new ProductNotFound(id);
    }

    return product;
}
