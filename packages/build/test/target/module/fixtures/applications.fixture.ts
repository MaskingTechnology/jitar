
import { Application, ResourcesList, Segmentation } from '../../../../src/source';
import { ModuleRepository } from '../../../../src/source/module';

import { MODULES } from './modules.fixture';
import { SEGMENTS } from './segments.fixture';

const noResources = new ResourcesList([]);
const noSegmentation = new Segmentation([]);

const emptyApplication = new Application(
    new ModuleRepository([]),
    noResources,
    noSegmentation
);

const unsegmentedApplication = new Application(
    new ModuleRepository([MODULES.GREETING]),
    noResources,
    noSegmentation
);

const singleSegmentApplication = new Application(
    new ModuleRepository([MODULES.ACCOUNT, MODULES.TRANSFER, MODULES.PAGE]),
    noResources,
    new Segmentation([SEGMENTS.BANK])
);

const multiSegmentApplication = new Application(
    new ModuleRepository([MODULES.ACCOUNT]),
    noResources,
    new Segmentation([SEGMENTS.BANK, SEGMENTS.AUDIT])
);

// The account module is segmented, but has no implementations in the reporting segment
const classSegmentApplication = new Application(
    new ModuleRepository([MODULES.ACCOUNT]),
    noResources,
    new Segmentation([SEGMENTS.REPORTING])
);

const mixedSegmentApplication = new Application(
    new ModuleRepository([MODULES.ACCOUNT]),
    noResources,
    new Segmentation([SEGMENTS.BANK, SEGMENTS.REPORTING])
);

// Contains a module that can't be written to the target location
const invalidApplication = new Application(
    new ModuleRepository([MODULES.GREETING, MODULES.OUTSIDE]),
    noResources,
    noSegmentation
);

export const APPLICATIONS =
{
    EMPTY: emptyApplication,
    UNSEGMENTED: unsegmentedApplication,
    SINGLE_SEGMENT: singleSegmentApplication,
    MULTI_SEGMENT: multiSegmentApplication,
    CLASS_SEGMENT: classSegmentApplication,
    MIXED_SEGMENT: mixedSegmentApplication,
    INVALID: invalidApplication
};
