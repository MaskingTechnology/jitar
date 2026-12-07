
const LogLevels =
{
    DEBUG: 0,
    INFO: 1,
    WARN: 2,
    ERROR: 3,
    FATAL: 4
} as const;

type LogLevel = typeof LogLevels[keyof typeof LogLevels];

export default LogLevels;
export type { LogLevel };
