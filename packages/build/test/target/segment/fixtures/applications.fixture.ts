
import { Application, ResourcesList, Segmentation } from '../../../../src/source';
import { ModuleRepository } from '../../../../src/source/module';

import { MODULES } from './modules.fixture';
import { SEGMENTS } from './segments.fixture';

const modules = new ModuleRepository([MODULES.ORDER, MODULES.REPORT, MODULES.FORMAT]);
const noResources = new ResourcesList([]);

const unsegmentedApplication = new Application(
    modules,
    noResources,
    new Segmentation([])
);

const singleSegmentApplication = new Application(
    modules,
    noResources,
    new Segmentation([SEGMENTS.ORDER])
);

const multiSegmentApplication = new Application(
    modules,
    noResources,
    new Segmentation([SEGMENTS.ORDER, SEGMENTS.REPORTING])
);

const emptySegmentApplication = new Application(
    modules,
    noResources,
    new Segmentation([SEGMENTS.EMPTY])
);

// Contains a segment that can't be written to the target location
const outsideSegmentApplication = new Application(
    modules,
    noResources,
    new Segmentation([SEGMENTS.REPORTING, SEGMENTS.OUTSIDE])
);

// Contains a segment that can't be generated
const invalidVersionApplication = new Application(
    modules,
    noResources,
    new Segmentation([SEGMENTS.INVALID_VERSION])
);

export const APPLICATIONS =
{
    UNSEGMENTED: unsegmentedApplication,
    SINGLE_SEGMENT: singleSegmentApplication,
    MULTI_SEGMENT: multiSegmentApplication,
    EMPTY_SEGMENT: emptySegmentApplication,
    OUTSIDE_SEGMENT: outsideSegmentApplication,
    INVALID_VERSION: invalidVersionApplication
};
