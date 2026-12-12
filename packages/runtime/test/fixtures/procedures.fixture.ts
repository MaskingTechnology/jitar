
import { AccessLevels, type AccessLevel, Implementation, NamedParameter, Procedure, Version } from '@jitar/execution';

import { ERRORS } from './errors.fixture';

function createProcedure(fqn: string, executable: Function, access: AccessLevel = AccessLevels.PUBLIC, parameters: NamedParameter[] = []): Procedure
{
    const procedure = new Procedure(fqn);
    procedure.addImplementation(new Implementation(Version.DEFAULT, access, parameters, executable));

    return procedure;
}

const greetProcedure = createProcedure('greet', (name: string) => `Hello ${name}`, AccessLevels.PUBLIC, [new NamedParameter('name', false)]);
const protectedProcedure = createProcedure('protected', () => 'protected', AccessLevels.PROTECTED);
const booleanProcedure = createProcedure('boolean', () => true);
const numberProcedure = createProcedure('number', () => 42);
const objectProcedure = createProcedure('object', () => ({ name: 'Jitar' }));
const nullProcedure = createProcedure('null', () => null);
const undefinedProcedure = createProcedure('undefined', () => undefined);
const teapotProcedure = createProcedure('teapot', () => { throw ERRORS.TEAPOT; });
const failingProcedure = createProcedure('failing', () => { throw ERRORS.RUN; });

export const PROCEDURES =
{
    GREET: greetProcedure,
    PROTECTED: protectedProcedure,
    BOOLEAN: booleanProcedure,
    NUMBER: numberProcedure,
    OBJECT: objectProcedure,
    NULL: nullProcedure,
    UNDEFINED: undefinedProcedure,
    TEAPOT: teapotProcedure,
    FAILING: failingProcedure
};
