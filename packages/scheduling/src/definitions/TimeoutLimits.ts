
// setTimeout runs immediately for a delay outside these limits
const TimeoutLimits =
{
    MINIMUM: 1,
    MAXIMUM: 2147483647
} as const;

export default TimeoutLimits;
