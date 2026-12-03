
const Indicators =
{
    GENERATOR: '*',
    PRIVATE: '#'
} as const;

type Indicator = typeof Indicators[keyof typeof Indicators];

const INDICATOR_VALUES: string[] = Object.values(Indicators);

function isIndicator(value: string): boolean
{
    return INDICATOR_VALUES.includes(value);
}

export default Indicators;
export type { Indicator };
export { isIndicator };
