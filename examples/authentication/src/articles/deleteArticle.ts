
import { NotFound } from 'jitar';

import logAction from '../audit/logAction';
import type User from '../security/User';

import articles from './articles';

export default async function deleteArticle(id: number, user: User): Promise<string>
{
    if (articles.delete(id) === false)
    {
        throw new NotFound(`Article ${id} not found`);
    }

    await logAction(user, `deleted article ${id}`);

    return `Article ${id} deleted`;
}
