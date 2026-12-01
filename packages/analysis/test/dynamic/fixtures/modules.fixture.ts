
import { CLASSES } from './classes.fixture';
import { FUNCTIONS } from './functions.fixture';
import { OBJECTS } from './objects.fixture';

const mixedModule =
{
    Person: CLASSES.CHILD,
    johnDoe: OBJECTS.CLASS,
    requiredFunction: FUNCTIONS.REQUIRED_ARGS
};

const emptyModule = {};

export const MODULES =
{
    MIXED: mixedModule,
    EMPTY: emptyModule
};
