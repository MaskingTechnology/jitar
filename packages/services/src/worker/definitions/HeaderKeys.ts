
// Request headers of the services. Request header names are case insensitive (see Request in @jitar/execution).
const HeaderKeys =
{
    JITAR_DATA_ENCODING: 'x-jitar-data-encoding',
    JITAR_TRUST_KEY: 'x-jitar-trust-key'
} as const;

export default HeaderKeys;
