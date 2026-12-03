
import { FileNotFound, InvalidPath } from '../../../../src';
import FileNotRead from '../../../../src/files/errors/FileNotRead';

const fileNotFound = new FileNotFound('missing.txt');
const fileNotRead = new FileNotRead('secret.txt');
const invalidPath = new InvalidPath('../outside.txt');

export const ERRORS =
{
    FILE_NOT_FOUND: fileNotFound,
    FILE_NOT_FOUND_MESSAGE: "File could not be found from 'missing.txt'",

    FILE_NOT_READ: fileNotRead,
    FILE_NOT_READ_MESSAGE: "File could not be read from 'secret.txt'",

    INVALID_PATH: invalidPath,
    INVALID_PATH_MESSAGE: "Invalid path '../outside.txt'"
};
