
import { FileNotFound, InvalidLocation } from '../../../../src';

const fileNotFound = new FileNotFound('missing.txt');
const invalidLocation = new InvalidLocation('../outside.txt');

export const ERRORS =
{
    FILE_NOT_FOUND: fileNotFound,
    FILE_NOT_FOUND_MESSAGE: "File could not be found from 'missing.txt'",

    INVALID_LOCATION: invalidLocation,
    INVALID_LOCATION_MESSAGE: "Invalid location '../outside.txt'"
};
