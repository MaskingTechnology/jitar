
import { AccessLevels, Implementation, NamedParameter, Procedure, type Request, Version } from '@jitar/execution';

import { DATA_ENCODING } from './dataEncoding.fixture';

const publicProcedure = new Procedure('public');
publicProcedure.addImplementation(new Implementation(Version.DEFAULT, AccessLevels.PUBLIC, [], () => 'public'));

const protectedProcedure = new Procedure('protected');
protectedProcedure.addImplementation(new Implementation(Version.DEFAULT, AccessLevels.PROTECTED, [], () => 'protected'));

const privateProcedure = new Procedure('private');
privateProcedure.addImplementation(new Implementation(Version.DEFAULT, AccessLevels.PRIVATE, [], () => 'private'));

// Returns the given date, to check the (de)serialization of the arguments and result
const echoDateProcedure = new Procedure('echoDate');
echoDateProcedure.addImplementation(new Implementation(Version.DEFAULT, AccessLevels.PUBLIC, [new NamedParameter('date')], (date: Date) => date));

// Returns the data encoding header it is executed with
const readEncodingProcedure = new Procedure('readEncoding');
readEncodingProcedure.addImplementation(new Implementation(Version.DEFAULT, AccessLevels.PUBLIC, [], function (this: Request)
{
    return this.getHeader(DATA_ENCODING.KEY);
}));

export const PROCEDURES =
{
    PUBLIC: publicProcedure,
    PROTECTED: protectedProcedure,
    PRIVATE: privateProcedure,
    ECHO_DATE: echoDateProcedure,
    READ_ENCODING: readEncodingProcedure
};
