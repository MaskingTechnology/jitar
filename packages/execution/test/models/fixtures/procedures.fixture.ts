
import Procedure from '../../../src/models/Procedure';

import { IMPLEMENTATIONS } from './implementations.fixture';

export const PROCEDURES =
{
    PRIVATE: new Procedure('private')
        .addImplementation(IMPLEMENTATIONS.PRIVATE),

    PROTECTED: new Procedure('protected')
        .addImplementation(IMPLEMENTATIONS.PROTECTED),

    PUBLIC: new Procedure('public')
        .addImplementation(IMPLEMENTATIONS.PUBLIC),

    HIDDEN_PUBLIC: new Procedure('public') // Private procedure with the fqn of the public one
        .addImplementation(IMPLEMENTATIONS.PRIVATE),

    PARAMETERS: new Procedure('parameter')
        .addImplementation(IMPLEMENTATIONS.PARAMETERS),

    REST: new Procedure('rest')
        .addImplementation(IMPLEMENTATIONS.REST),

    REST_ARRAY: new Procedure('restArray')
        .addImplementation(IMPLEMENTATIONS.REST_ARRAY),

    REST_OBJECT: new Procedure('restObject')
        .addImplementation(IMPLEMENTATIONS.REST_OBJECT),

    BROKEN: new Procedure('broken')
        .addImplementation(IMPLEMENTATIONS.BROKEN),

    CONTEXT: new Procedure('context')
        .addImplementation(IMPLEMENTATIONS.CONTEXT),

    VERSIONED: new Procedure('versioned')
        .addImplementation(IMPLEMENTATIONS.V1_0_0)
        .addImplementation(IMPLEMENTATIONS.V1_0_5)
        .addImplementation(IMPLEMENTATIONS.V1_1_0),

    REPLACED: new Procedure('replaced')
        .addImplementation(IMPLEMENTATIONS.ORIGINAL)
        .addImplementation(IMPLEMENTATIONS.REPLACEMENT),

    DEFAULT_VERSIONED: new Procedure('defaultVersioned')
        .addImplementation(IMPLEMENTATIONS.V0_0_0)
        .addImplementation(IMPLEMENTATIONS.V2_0_0)
};
