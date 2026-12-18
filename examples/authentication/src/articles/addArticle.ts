
import logAction from '../audit/logAction';
import type User from '../security/User';

import type Article from './Article';
import articles from './articles';

let lastId = articles.size;

export default async function addArticle(title: string, user: User): Promise<Article>
{
    // The user is provided by the authentication middleware, and not by the client.
    const article = { id: ++lastId, title, author: user.name };

    articles.set(article.id, article);

    await logAction(user, `added article ${article.id}`);

    return article;
}
