
import Generator from '../../../../src/target/segment/Generator';

import { SEGMENTS } from './segments.fixture';

const orderGenerator = new Generator(SEGMENTS.ORDER);
const unsegmentedModuleGenerator = new Generator(SEGMENTS.UNSEGMENTED_MODULE);
const classOnlyGenerator = new Generator(SEGMENTS.CLASS_ONLY);
const noMembersGenerator = new Generator(SEGMENTS.NO_MEMBERS);
const versionedGenerator = new Generator(SEGMENTS.VERSIONED);
const parametersGenerator = new Generator(SEGMENTS.PARAMETERS);
const propertiesGenerator = new Generator(SEGMENTS.PROPERTIES);
const emptyGenerator = new Generator(SEGMENTS.EMPTY);
const invalidVersionGenerator = new Generator(SEGMENTS.INVALID_VERSION);

export const GENERATORS =
{
    ORDER: orderGenerator,
    UNSEGMENTED_MODULE: unsegmentedModuleGenerator,
    CLASS_ONLY: classOnlyGenerator,
    NO_MEMBERS: noMembersGenerator,
    VERSIONED: versionedGenerator,
    PARAMETERS: parametersGenerator,
    PROPERTIES: propertiesGenerator,
    EMPTY: emptyGenerator,
    INVALID_VERSION: invalidVersionGenerator
};
