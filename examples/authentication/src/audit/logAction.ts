
import type User from '../security/User';

export default async function logAction(user: User, action: string): Promise<void>
{
    console.log(`AUDIT: ${user.name} (${user.role}) ${action}`);
}
