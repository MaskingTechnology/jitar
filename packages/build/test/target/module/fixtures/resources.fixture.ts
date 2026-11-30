
import { ResourcesList } from '../../../../src/source';

import { FILENAMES } from './filenames.fixture';

const noResources = new ResourcesList([]);

// Marks the segmented account module as a resource
const accountResources = new ResourcesList([FILENAMES.ACCOUNT]);

export const RESOURCES =
{
    NONE: noResources,
    ACCOUNT: accountResources
};
