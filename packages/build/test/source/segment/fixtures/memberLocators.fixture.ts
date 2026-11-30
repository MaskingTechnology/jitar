
import MemberLocator from '../../../../src/source/segment/MemberLocator';

import { REPOSITORIES } from './repositories.fixture';

const generalLocator = new MemberLocator(REPOSITORIES.GENERAL);

export const MEMBER_LOCATORS =
{
    GENERAL: generalLocator
};
