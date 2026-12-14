
// Port 0 would make the system pick a free port, which the address of the service cannot name
const PortLimits =
{
    MINIMUM: 1,
    MAXIMUM: 65535
} as const;

export default PortLimits;
