---
layout: doc

prev:
    text: Health checks
    link: /deploy/health-checks

next:
    text: Http configuration
    link: /deploy/http-configuration

---

# Runtime options

The server accepts a few command line arguments to configure its runtime behavior. A fully configured command line looks like this:

```bash
jitar start --service=services/standalone.json --env-file=.env --log-level=info
```

A value can also be given as the next argument, like `--log-level info`. Use the `=` form for a value that starts with `--`.

Every option needs a value, and an option the command doesn't know is rejected, so a typo like `--log-levl` fails instead of being ignored. Use `jitar help start` to list the options.

## Service file

The `--service` argument must be specified to point to the server configuration file. More information regarding the configuration file can be found in the [runtime services](../fundamentals/runtime-services#basic-configuration) section.

## Environment file

The `--env-file` argument can be used to specify a file that contains environment variables. This is an optional argument without a default value. When given, the file must exist.

## Log level

To control the level of logging, the optional `--log-level` argument can be used. The default for this value is `info`. A more elaborate description of the log levels can be found in the [logging](../monitor/logging) section.
