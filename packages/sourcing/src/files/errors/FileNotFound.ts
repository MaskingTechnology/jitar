
import { NotFound } from '@jitar/errors';

export default class FileNotFound extends NotFound
{
    constructor(filename: string)
    {
        super(`File could not be found from '${filename}'`);
    }
}
