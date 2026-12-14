#!/usr/bin/env node

import { createRequire } from 'node:module';
import process from 'node:process';

import { Cli } from '@jitar/cli';
import { Logger } from '@jitar/logging';

const PACKAGE_JSON = '../package.json';

const logger = new Logger();

try
{
    const require = createRequire(import.meta.url);
    const { version } = require(PACKAGE_JSON);

    const cli = new Cli(version);

    await cli.start();
}
catch (error: unknown)
{
    logger.fatal(error);

    process.exitCode = 1;
}
