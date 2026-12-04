
import { Response, StatusCodes } from '@jitar/execution';

import { VALUES } from './values.fixture';

export const RESPONSES =
{
    // The echoing runners respond with the name of the requested procedure
    FIRST: new Response(StatusCodes.OK, 'first'),
    SECOND: new Response(StatusCodes.OK, 'second'),

    // The default response of the test remote
    REMOTE: new Response(StatusCodes.OK, VALUES.REMOTE_RESULT)
};
