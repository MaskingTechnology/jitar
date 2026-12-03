
import { NotFound } from '@jitar/errors';

export default class FileNotFound extends NotFound
{
    constructor(path: string)
    {
        super(`File could not be found from '${path}'`);
    }
}
