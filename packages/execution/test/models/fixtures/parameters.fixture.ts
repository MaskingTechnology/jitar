
import NamedParameter from '../../../src/models/NamedParameter';

export const PARAMETERS =
{
    MANDATORY: new NamedParameter('mandatory', false),
    OPTIONAL: new NamedParameter('optional', true),
    REST: new NamedParameter('...rest', false)
};
