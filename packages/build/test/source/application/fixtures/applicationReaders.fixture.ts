
import ProjectFileManager from '../../../../src/ProjectFileManager';
import ApplicationReader from '../../../../src/source/application/Reader';

import { CONFIGURATIONS } from '../../../fixtures';

export const APPLICATION_READERS =
{
    GENERAL: new ApplicationReader(ProjectFileManager.fromConfiguration(CONFIGURATIONS.GENERAL))
};
