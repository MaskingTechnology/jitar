
import { File } from '../../../../src';

const bufferContent = Buffer.from('Hello Jitar');
const stringContent = '{ "name": "Jitar" }';

const bufferFile = new File('data.txt', 'text/plain', bufferContent);
const stringFile = new File('data.json', 'application/json', stringContent);

export const FILES =
{
    BUFFER: bufferFile,
    BUFFER_LOCATION: 'data.txt',
    BUFFER_TYPE: 'text/plain',
    BUFFER_CONTENT: bufferContent,
    BUFFER_SIZE: 11,

    STRING: stringFile,
    STRING_CONTENT: stringContent,
    STRING_SIZE: 19
};
