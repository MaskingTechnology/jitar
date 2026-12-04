
import { describe, expect, it } from 'vitest';

import { LogLevels } from '../../src/definitions/LogLevel';
import InvalidLogLevel from '../../src/errors/InvalidLogLevel';
import LogLevelParser from '../../src/utils/LogLevelParser';

const logLevelParser = new LogLevelParser();

describe('utils/LogLevelParser', () =>
{
    describe('.parse(logLevel)', () =>
    {
        it('should parse a debug log level', () =>
        {
            const logLevel = logLevelParser.parse('DEBUG');

            expect(logLevel).toEqual(LogLevels.DEBUG);
        });

        it('should parse an info log level', () =>
        {
            const logLevel = logLevelParser.parse('INFO');

            expect(logLevel).toEqual(LogLevels.INFO);
        });

        it('should parse a warn log level', () =>
        {
            const logLevel = logLevelParser.parse('WARN');

            expect(logLevel).toEqual(LogLevels.WARN);
        });

        it('should parse an error log level', () =>
        {
            const logLevel = logLevelParser.parse('ERROR');

            expect(logLevel).toEqual(LogLevels.ERROR);
        });

        it('should parse a fatal log level', () =>
        {
            const logLevel = logLevelParser.parse('FATAL');

            expect(logLevel).toEqual(LogLevels.FATAL);
        });

        it('should parse log levels case insensitive', () =>
        {
            const lowerCaseLogLevel = logLevelParser.parse('fatal');
            const mixedCaseLogLevel = logLevelParser.parse('Warn');

            expect(lowerCaseLogLevel).toEqual(LogLevels.FATAL);
            expect(mixedCaseLogLevel).toEqual(LogLevels.WARN);
        });

        it('should throw an invalid log level error for an unknown log level', () =>
        {
            const run = () => logLevelParser.parse('all');

            expect(run).toThrow(new InvalidLogLevel('all'));
        });
    });
});
