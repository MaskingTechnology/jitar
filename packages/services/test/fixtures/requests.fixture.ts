
import { Request, RunModes, Version } from '@jitar/execution';

export const REQUESTS =
{
    FIRST: new Request('first', Version.DEFAULT, new Map(), new Map(), RunModes.NORMAL),
    SECOND: new Request('second', Version.DEFAULT, new Map(), new Map(), RunModes.NORMAL),
    NON_EXISTING: new Request('nonExisting', Version.DEFAULT, new Map(), new Map(), RunModes.NORMAL)
};
