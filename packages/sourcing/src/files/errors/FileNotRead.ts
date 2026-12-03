
import { ServerError } from '@jitar/errors';

export default class FileNotRead extends ServerError
{
    constructor(filename: string)
    {
        super(`File could not be read from '${filename}'`);
    }
}
