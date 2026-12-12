
import { CLASSES } from './classes.fixture';

const Child = CLASSES.CHILD;

function requiredFunction(a: string, b: typeof Child, c: number): string
{
    return a + b + c;
}

function optionalFunction(a: string, b = new Child(1, 'Jane', 'Doe', 42), c = 0): string
{
    return a + b + c;
}

async function asyncFunction(a: number): Promise<number>
{
    return a;
}

const arrowFunction = (a: number, b: number): number => a + b;

const singleParameterArrowFunction = (a: number) => a;

const asyncArrowFunction = async (a: number): Promise<number> => a;

export const FUNCTIONS =
{
    REQUIRED_ARGS: requiredFunction,
    OPTIONAL_ARGS: optionalFunction,
    ASYNC: asyncFunction,
    ARROW: arrowFunction,
    ARROW_SINGLE_PARAMETER: singleParameterArrowFunction,
    ARROW_ASYNC: asyncArrowFunction
};
