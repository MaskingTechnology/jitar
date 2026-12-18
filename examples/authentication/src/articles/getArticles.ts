
import type Article from './Article';
import articles from './articles';

export default async function getArticles(): Promise<Article[]>
{
    return [...articles.values()];
}
