
import type Product from './Product';
import products from './products';

export default async function getProducts(): Promise<Product[]>
{
    return products;
}
