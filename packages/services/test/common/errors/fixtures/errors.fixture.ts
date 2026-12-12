
import InvalidPoolSize from '../../../../src/common/errors/InvalidPoolSize';

export const ERRORS =
{
    INVALID_POOL_SIZE: new InvalidPoolSize(0),
    INVALID_POOL_SIZE_SIZE: 0,
    INVALID_POOL_SIZE_MESSAGE: "Invalid pool size '0', it must be a whole number of at least 1"
};
