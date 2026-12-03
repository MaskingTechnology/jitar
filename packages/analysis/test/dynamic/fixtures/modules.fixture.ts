
import { CLASSES } from './classes.fixture';
import { FUNCTIONS } from './functions.fixture';
import { OBJECTS } from './objects.fixture';

const mixedModule =
{
    Person: CLASSES.CHILD,
    johnDoe: OBJECTS.CLASS,
    requiredFunction: FUNCTIONS.REQUIRED_ARGS
};

function* generatorFunction(): Generator<number>
{
    yield 1;
}

const specialModule =
{
    nothing: null,
    missing: undefined,
    load: FUNCTIONS.ASYNC,
    numbers: generatorFunction,
    sum: FUNCTIONS.ARROW,
    Base: CLASSES.PARENT
};

const emptyModule = {};

export const MODULES =
{
    MIXED: mixedModule,
    SPECIAL: specialModule, // Null, undefined, async, generator and arrow members, exported under other names
    EMPTY: emptyModule
};
