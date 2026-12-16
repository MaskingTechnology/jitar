
import { greet } from './greet';

export async function welcome(): Promise<string>
{
    return greet();
}
