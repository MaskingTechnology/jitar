
import type ProviderService from '../ProviderService';

/* eslint-disable @typescript-eslint/no-empty-object-type */

interface Repository extends ProviderService
{
    // Empty on purpose: it names the repository role that LocalRepository and RemoteRepository
    // implement, as Gateway and Worker do for theirs
}

export default Repository;
