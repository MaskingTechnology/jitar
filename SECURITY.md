# Security Policy

## Supported Versions

Jitar is still pre-1.0, so only the latest release is supported. Security fixes are
published in a new release and aren't backported to older versions, so please keep your
installation up to date.

## Reporting a Vulnerability

Please don't report security vulnerabilities in public issues, discussions or on Discord.

Use GitHub's [private vulnerability reporting](https://github.com/MaskingTechnology/jitar/security/advisories/new)
instead. If you can't use GitHub, send an email to <info@masking.tech>.

Please include:

- the affected package and version;
- a description of the vulnerability and its impact;
- the steps, or a minimal example, to reproduce it.

### What to expect

- We confirm that we received your report within 5 working days.
- We keep you informed at least every two weeks until the report is resolved.
- If we accept the report, we fix it in a new release and publish a security advisory.
  We credit you in the advisory, unless you prefer to stay anonymous.
- If we decline the report, we explain why.

Please keep the vulnerability private until the fix is released.

### Scope

Jitar secures what it exposes itself, like its endpoints, access levels, trust keys and
file access. Applications are responsible for their own security, like authentication and
rate limiting. See the [security documentation](./documentation/docs/develop/security.md)
for the full division.

Not sure whether something is in scope? Report it privately anyway.
