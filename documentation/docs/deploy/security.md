---
description: Production security checklist for Jitar deployments - trust keys, network layout, HTTPS, headers and secrets.
---

# Securing a deployment

This page covers the deployment side of security. For what your application code must handle, like authentication and CSRF, see [Security](../develop/security).

## Checklist

- [ ] Every function has the lowest [access level](../concepts/segments#access-levels) it needs. Only functions that the browser or external clients call are `public`.
- [ ] Public functions that need it check [authentication and authorization](../develop/security#authentication-and-authorization) and [validate their input](../develop/validation).
- [ ] Workers with protected functions, and the gateway, have the same [trust key](#trust-keys), from a secret store or environment variable.
- [ ] Only the proxy (or gateway and repository) is reachable from outside. Workers and the gateway's `/workers` endpoints are on a private network.
- [ ] HTTPS is terminated by a proxy or load balancer in front of Jitar, which also sends HSTS. See [HTTPS](../develop/security#https).
- [ ] `proxied` is `true` (the default) only when a proxy sets the `X-Forwarded-*` headers. See [Forwarded headers](../develop/security#forwarded-headers).
- [ ] The `assets` patterns only match frontend files, and the asset root contains no symbolic links.
- [ ] No secrets in shared modules, error messages or the frontend bundle.
- [ ] Rate limiting at the proxy or load balancer.

## Trust keys

A trust key is a shared secret between the services of one application. It does two things:

| Configured on | Protects |
|:--|:--|
| **Worker** `trustKey` | Its `protected` functions: a call needs the `X-Jitar-Trust-Key` header with the same key |
| **Gateway** `trustKey` | Worker management: registering, reporting and removing workers needs the same key |

Workers add their own trust key to every call they make to other segments, so protected functions work between segments without extra code.

```json
// gateway
{ "gateway": { "trustKey": "${JITAR_TRUST_KEY}" } }
```

```json
// every worker
{ "worker": { "gateway": "http://gateway.internal:3000", "segments": ["order"], "trustKey": "${JITAR_TRUST_KEY}" } }
```

::: danger WITHOUT A TRUST KEY
* A **worker without a trust key** accepts every call to a protected function that doesn't carry a trust key header. Protected functions are then as open as public ones.
* A **gateway without a trust key** accepts worker registrations from anyone who can reach it. Anyone could register a worker for any function, receive part of the calls (with their arguments) and return their own results, or report and remove other workers.
* The **standalone service** has no trust key option.

Configure trust keys, or make sure only your own services can reach these processes.
:::

Use a long random value (for example `openssl rand -base64 32`), keep it out of version control, and rotate it by restarting all services with the new key. Only send it over private networks or HTTPS.

## Network layout

```txt
internet ──► load balancer (HTTPS) ──► proxy ──┬──► repository
                                               └──► gateway ──► workers
                                                  (private network)
```

* Expose only the entry point. Workers listen on all interfaces of their host, whatever `host` they advertise, so restrict access with your network or firewall.
* The gateway serves both function calls and the `/workers` endpoints for registration. When the gateway is reachable from outside, a trust key is required, and blocking `/workers` at your proxy adds a second line of defense.
* The health endpoints (`/health`, `/health/status`) are open on every service. They return check names and booleans only; block them at the proxy if you don't want them public.

## Secrets

* Pass secrets as environment variables and reference them with `${VAR}` in service and project files. Jitar fails to start when a referenced variable is not set.
* `--env-file` is convenient in development; in production prefer the secret mechanism of your platform.
* Never put secrets in modules that are in no segment or in a browser segment: they end up in the frontend bundle.
