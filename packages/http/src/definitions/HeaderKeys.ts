
import { HeaderKeys as ServiceHeaderKeys } from '@jitar/services';

const HeaderKeys =
{
    CACHE_CONTROL: 'cache-control',
    CONTENT_SECURITY_POLICY: 'content-security-policy',
    CONTENT_TYPE: 'content-type',
    CONTENT_TYPE_OPTIONS: 'x-content-type-options',
    JITAR_CONTENT_TYPE: 'x-jitar-content-type',
    JITAR_PROCEDURE_VERSION: 'x-jitar-procedure-version',
    JITAR_TRUST_KEY: ServiceHeaderKeys.JITAR_TRUST_KEY,
    X_FORWARDED_PROTO: 'x-forwarded-proto',
    X_FORWARDED_HOST: 'x-forwarded-host',
    X_FORWARDED_FOR: 'x-forwarded-for',
    POWERED_BY: 'x-powered-by'
} as const;

export default HeaderKeys;
