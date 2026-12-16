
import Generator from '../../../../src/target/segment/Generator';

import { SEGMENTS } from './segments.fixture';

const orderGenerator = new Generator(SEGMENTS.ORDER, SEGMENTS.ORDER.name);
const unsegmentedModuleGenerator = new Generator(SEGMENTS.UNSEGMENTED_MODULE, SEGMENTS.UNSEGMENTED_MODULE.name);
const classOnlyGenerator = new Generator(SEGMENTS.CLASS_ONLY, SEGMENTS.CLASS_ONLY.name);
const noMembersGenerator = new Generator(SEGMENTS.NO_MEMBERS, SEGMENTS.NO_MEMBERS.name);
const versionedGenerator = new Generator(SEGMENTS.VERSIONED, SEGMENTS.VERSIONED.name);
const parametersGenerator = new Generator(SEGMENTS.PARAMETERS, SEGMENTS.PARAMETERS.name);
const propertiesGenerator = new Generator(SEGMENTS.PROPERTIES, SEGMENTS.PROPERTIES.name);
const emptyGenerator = new Generator(SEGMENTS.EMPTY, SEGMENTS.EMPTY.name);
const invalidVersionGenerator = new Generator(SEGMENTS.INVALID_VERSION, SEGMENTS.INVALID_VERSION.name);
const unscopedGenerator = new Generator(SEGMENTS.ORDER);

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
    INVALID_VERSION: invalidVersionGenerator,
    UNSCOPED: unscopedGenerator
};
