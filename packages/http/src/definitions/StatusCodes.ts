
// HTTP-only status codes; the codes of the Jitar errors are in StatusCodes of @jitar/execution
const StatusCodes =
{
    FOUND: 302,
    METHOD_NOT_ALLOWED: 405
} as const;

export default StatusCodes;
