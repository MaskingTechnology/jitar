
import { ServerError } from '@jitar/errors';

export default class FileNotRead extends ServerError
{
    constructor(path: string)
    {
        super(`File could not be read from '${path}'`);
    }
}
