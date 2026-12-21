# Migrate from 0.13.x to 0.14.0

## Services configuration

The host and port configuration has moved into the `http` configuration, to prepare for supporting more protocols.

**Before**:

Configure the host and port number as URL.

```json
{
  "url": "http://service.example.com:3000",
  ...
}
```

**Current**:

Configure the host and port in the http configuration.

```json
{
  "http": {
    "host": "service.example.com",
    "port": 3000
  },
  ...
}
```

The `url` field is no longer accepted. Without `http`, the host is `localhost` and the port is `3000`. Set `host` to the name other services use to reach this one, for example when a worker registers at its gateway. The service always listens on all interfaces.

The URLs that point to other services, like `gateway` in a worker configuration and `gateway` and `repository` in a proxy configuration, haven't changed.

The port must be between 1 and 65535, and the `reportInterval` and `monitorInterval` must be at least 1.

## Environment variables in configuration files

A `${VARIABLE}` that isn't set now stops the service with an error, instead of being replaced by `null`.

**Before**:

```txt
"trustKey": "${JITAR_TRUST_KEY}"   →   "trustKey": "null" when JITAR_TRUST_KEY isn't set
```

**Current**:

```txt
Environment variable for '${JITAR_TRUST_KEY}' in 'services/worker.json' is not set
```

Set every variable that your configuration files use, for example in an environment file passed with `--env-file`.

Values are now escaped as JSON strings, so quotes and backslashes in a value no longer break the configuration. An unquoted variable can still be a number (`"port": ${PORT}`), but it can no longer hold JSON structure like a list or an object.

## Command line options

The CLI now rejects options that a command doesn't have, and options without a value.

**Before**:

```bash
jitar start --service=services/standalone.json --http-body-limit=204800  # option ignored
```

**Current**:

```txt
Unknown option '--http-body-limit' for command 'start'. Use 'jitar help start' to list its options
```

Remove options that a command doesn't list. Options can now also be written as `--key value`, next to `--key=value`.

A configuration file passed with `--config` must exist. Before, a missing file silently fell back to the default values.

## Vite plugin configuration

Middleware paths are now resolved from the configured source root, to align with other Jitar configurations.

**Before**:

Middleware registration with a path relative to the Vite build output folder (`build.outDir`), which mirrors the Vite root, like `./src/app`.

```ts
import jitar from '@jitar/plugin-vite';

export default defineConfig({
    root: './src/app',
    plugins: [jitar({
        projectRoot: '../../',
        sourceRoot: '../',
        middleware: ['./requesterMiddleware'] // resolved from the build output of ./src/app
        ...
    })]
});
```

**Current**:

Middleware registration with a path relative to the configured source root.

```ts
import jitar from '@jitar/plugin-vite';

export default defineConfig({
    root: './src/app',
    plugins: [jitar({
        projectRoot: '../../',
        sourceRoot: '../',
        middleware: ['./app/requesterMiddleware'] // resolved from ./src
        ...
    })]
});
```

The source root can no longer be the same as, or inside, the Vite root. The plugin then stops with an error, because backend code would end up in the browser bundle.

## Library exports

Only relevant when you use Jitar's internal API: `ConfigurationManager` is renamed to `LocalConfigurationManager`.
