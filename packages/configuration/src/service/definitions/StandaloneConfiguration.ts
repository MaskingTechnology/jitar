
import type { ValidationScheme } from '@jitar/validation';

import type RepositoryConfiguration from './RepositoryConfiguration';
import { validationScheme as repositoryScheme } from './RepositoryConfiguration';
import type WorkerConfiguration from './WorkerConfiguration';
import { validationScheme as workerScheme } from './WorkerConfiguration';

type StandaloneConfiguration = RepositoryConfiguration
                             & Pick<WorkerConfiguration, 'segments' | 'trustKey'>;

export default StandaloneConfiguration;

const validationScheme: ValidationScheme =
{
    ...repositoryScheme,
    segments: workerScheme.segments,
    trustKey: workerScheme.trustKey
};

export { validationScheme };
