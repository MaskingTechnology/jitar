
import ArrayParameter from '../../../src/models/ArrayParameter';
import NamedParameter from '../../../src/models/NamedParameter';
import ObjectParameter from '../../../src/models/ObjectParameter';

export const PARAMETERS =
{
    MANDATORY: new NamedParameter('mandatory', false),
    OPTIONAL: new NamedParameter('optional', true),
    REST: new NamedParameter('...rest', false),
    REST_ARRAY: new ArrayParameter([new NamedParameter('name', false), new NamedParameter('...rest', false)]),
    REST_OBJECT: new ObjectParameter([new NamedParameter('name', false), new NamedParameter('...rest', false)])
};
