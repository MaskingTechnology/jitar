
import { beforeEach, describe, expect, it } from 'vitest';

import { INPUT, LOGGERS, OUTPUT, writer } from './fixtures';

const defaultLogger = LOGGERS.DEFAULT;
const debugLogger = LOGGERS.DEBUG;
const infoLogger = LOGGERS.INFO;
const warnLogger = LOGGERS.WARN;
const errorLogger = LOGGERS.ERROR;
const fatalLogger = LOGGERS.FATAL;

beforeEach(() =>
{
    writer.clear();
});

describe('Logger', () =>
{
    describe('constructor(logLevel, writer)', () =>
    {
        it('should use the INFO log level by default', () =>
        {
            defaultLogger.debug(INPUT.STRING);
            defaultLogger.info(INPUT.STRING);

            expect(writer.messages).toHaveLength(1);
            expect(writer.lastMessage).toMatch(OUTPUT.INFO_LEVEL);
        });
    });

    describe('.debug(...message)', () =>
    {
        it('should write a DEBUG message to the debug writer at DEBUG level', () =>
        {
            debugLogger.debug(INPUT.STRING);

            expect(writer.lastMessage).toMatch(OUTPUT.DEBUG_LEVEL);
            expect(writer.lastMethod).toBe('debug');
        });

        it('should not write when the log level is above DEBUG', () =>
        {
            infoLogger.debug(INPUT.STRING);

            expect(writer.messages).toHaveLength(0);
        });
    });

    describe('.info(...message)', () =>
    {
        it('should write an INFO message to the info writer at INFO level', () =>
        {
            infoLogger.info(INPUT.STRING);

            expect(writer.lastMessage).toMatch(OUTPUT.INFO_LEVEL);
            expect(writer.lastMethod).toBe('info');
        });

        it('should write when the log level is below INFO', () =>
        {
            debugLogger.info(INPUT.STRING);

            expect(writer.messages).toHaveLength(1);
        });

        it('should not write when the log level is above INFO', () =>
        {
            warnLogger.info(INPUT.STRING);

            expect(writer.messages).toHaveLength(0);
        });
    });

    describe('.warn(...message)', () =>
    {
        it('should write a WARN message to the warn writer at WARN level', () =>
        {
            warnLogger.warn(INPUT.STRING);

            expect(writer.lastMessage).toMatch(OUTPUT.WARN_LEVEL);
            expect(writer.lastMethod).toBe('warn');
        });

        it('should write when the log level is below WARN', () =>
        {
            infoLogger.warn(INPUT.STRING);

            expect(writer.messages).toHaveLength(1);
        });

        it('should not write when the log level is above WARN', () =>
        {
            errorLogger.warn(INPUT.STRING);

            expect(writer.messages).toHaveLength(0);
        });
    });

    describe('.error(...message)', () =>
    {
        it('should write an ERROR message to the error writer at ERROR level', () =>
        {
            errorLogger.error(INPUT.STRING);

            expect(writer.lastMessage).toMatch(OUTPUT.ERROR_LEVEL);
            expect(writer.lastMethod).toBe('error');
        });

        it('should write when the log level is below ERROR', () =>
        {
            warnLogger.error(INPUT.STRING);

            expect(writer.messages).toHaveLength(1);
        });

        it('should not write when the log level is above ERROR', () =>
        {
            fatalLogger.error(INPUT.STRING);

            expect(writer.messages).toHaveLength(0);
        });
    });

    describe('.fatal(...message)', () =>
    {
        it('should write a FATAL message to the error writer at FATAL level', () =>
        {
            fatalLogger.fatal(INPUT.STRING);

            expect(writer.lastMessage).toMatch(OUTPUT.FATAL_LEVEL);
            expect(writer.lastMethod).toBe('error');
        });

        it('should write when the log level is below FATAL', () =>
        {
            debugLogger.fatal(INPUT.STRING);

            expect(writer.messages).toHaveLength(1);
        });
    });

    describe('Message formatting', () =>
    {
        it('should format a string', () =>
        {
            infoLogger.info(INPUT.STRING);

            expect(writer.lastMessage).toMatch(OUTPUT.STRING);
        });

        it('should format a number', () =>
        {
            infoLogger.info(INPUT.NUMBER);

            expect(writer.lastMessage).toMatch(OUTPUT.NUMBER);
        });

        it('should format a boolean', () =>
        {
            infoLogger.info(INPUT.BOOLEAN);

            expect(writer.lastMessage).toMatch(OUTPUT.BOOLEAN);
        });

        it('should format an object as JSON', () =>
        {
            infoLogger.info(INPUT.OBJECT);

            expect(writer.lastMessage).toMatch(OUTPUT.OBJECT);
        });

        it('should format a nested object as JSON', () =>
        {
            infoLogger.info(INPUT.NESTED_OBJECT);

            expect(writer.lastMessage).toMatch(OUTPUT.NESTED_OBJECT);
        });

        it('should format a circular reference in an object as [Circular]', () =>
        {
            infoLogger.info(INPUT.CIRCULAR_OBJECT);

            expect(writer.lastMessage).toMatch(OUTPUT.CIRCULAR_OBJECT);
        });

        it('should format a shared reference in an object in full', () =>
        {
            infoLogger.info(INPUT.SHARED_REFERENCE_OBJECT);

            expect(writer.lastMessage).toMatch(OUTPUT.SHARED_REFERENCE_OBJECT);
        });

        it('should format a bigint in an object as a string', () =>
        {
            infoLogger.info(INPUT.BIGINT_OBJECT);

            expect(writer.lastMessage).toMatch(OUTPUT.BIGINT_OBJECT);
        });

        it('should format an error in an object by its message', () =>
        {
            infoLogger.info(INPUT.ERROR_OBJECT);

            expect(writer.lastMessage).toMatch(OUTPUT.ERROR_OBJECT);
        });

        it('should format a map as an object of its entries', () =>
        {
            infoLogger.info(INPUT.MAP);

            expect(writer.lastMessage).toMatch(OUTPUT.MAP);
        });

        it('should format a map in an object as an object of its entries', () =>
        {
            infoLogger.info(INPUT.NESTED_MAP);

            expect(writer.lastMessage).toMatch(OUTPUT.NESTED_MAP);
        });

        it('should format a circular reference in a map as [Circular]', () =>
        {
            infoLogger.info(INPUT.CIRCULAR_MAP);

            expect(writer.lastMessage).toMatch(OUTPUT.CIRCULAR_MAP);
        });

        it('should format a map that cannot be converted as [Unformattable]', () =>
        {
            infoLogger.info(INPUT.UNFORMATTABLE_MAP);

            expect(writer.lastMessage).toMatch(OUTPUT.UNFORMATTABLE_MAP);
        });

        it('should format a set as an array of its values', () =>
        {
            infoLogger.info(INPUT.SET);

            expect(writer.lastMessage).toMatch(OUTPUT.SET);
        });

        it('should format a set in an object as an array of its values', () =>
        {
            infoLogger.info(INPUT.NESTED_SET);

            expect(writer.lastMessage).toMatch(OUTPUT.NESTED_SET);
        });

        it('should format an array with indented items', () =>
        {
            infoLogger.info(INPUT.ARRAY);

            expect(writer.lastMessage).toMatch(OUTPUT.ARRAY);
        });

        it('should format a nested array with increasing indentation', () =>
        {
            infoLogger.info(INPUT.NESTED_ARRAY);

            expect(writer.lastMessage).toMatch(OUTPUT.NESTED_ARRAY);
        });

        it('should format a circular reference in an array as [Circular]', () =>
        {
            infoLogger.info(INPUT.CIRCULAR_ARRAY);

            expect(writer.lastMessage).toMatch(OUTPUT.CIRCULAR_ARRAY);
        });

        it('should format a reference to an enclosing array in an object as [Circular]', () =>
        {
            infoLogger.info(INPUT.CIRCULAR_ARRAY_OBJECT);

            expect(writer.lastMessage).toMatch(OUTPUT.CIRCULAR_ARRAY_OBJECT);
        });

        it('should format a shared reference in an array in full', () =>
        {
            infoLogger.info(INPUT.SHARED_REFERENCE_ARRAY);

            expect(writer.lastMessage).toMatch(OUTPUT.SHARED_REFERENCE_ARRAY);
        });

        it('should format a function', () =>
        {
            infoLogger.info(INPUT.FUNCTION);

            expect(writer.lastMessage).toMatch(OUTPUT.FUNCTION);
        });

        it('should format undefined', () =>
        {
            infoLogger.info(INPUT.UNDEFINED);

            expect(writer.lastMessage).toMatch(OUTPUT.UNDEFINED);
        });

        it('should format null', () =>
        {
            infoLogger.info(INPUT.NULL);

            expect(writer.lastMessage).toMatch(OUTPUT.NULL);
        });

        it('should format an error by its name and message', () =>
        {
            infoLogger.info(INPUT.ERROR);

            expect(writer.lastMessage).toMatch(OUTPUT.ERROR);
        });

        it('should format an error without a message by its name', () =>
        {
            infoLogger.info(INPUT.ERROR_WITHOUT_MESSAGE);

            expect(writer.lastMessage).toMatch(OUTPUT.ERROR_WITHOUT_MESSAGE);
        });

        it('should format an error with its cause', () =>
        {
            infoLogger.info(INPUT.ERROR_WITH_CAUSE);

            expect(writer.lastMessage).toMatch(OUTPUT.ERROR_WITH_CAUSE);
        });

        it('should format an error with a nested cause', () =>
        {
            infoLogger.info(INPUT.ERROR_WITH_NESTED_CAUSE);

            expect(writer.lastMessage).toMatch(OUTPUT.ERROR_WITH_NESTED_CAUSE);
        });

        it('should format a self-referencing error cause as [Circular]', () =>
        {
            infoLogger.info(INPUT.ERROR_WITH_SELF_CAUSE);

            expect(writer.lastMessage).toMatch(OUTPUT.ERROR_WITH_SELF_CAUSE);
        });

        it('should format a looping error cause chain as [Circular]', () =>
        {
            infoLogger.info(INPUT.ERROR_WITH_LOOPING_CAUSE);

            expect(writer.lastMessage).toMatch(OUTPUT.ERROR_WITH_LOOPING_CAUSE);
        });

        it('should format a reference to an enclosing error in an object cause as [Circular]', () =>
        {
            infoLogger.info(INPUT.ERROR_WITH_CIRCULAR_OBJECT_CAUSE);

            expect(writer.lastMessage).toMatch(OUTPUT.ERROR_WITH_CIRCULAR_OBJECT_CAUSE);
        });

        it('should join multiple values with a space', () =>
        {
            infoLogger.info(...INPUT.MULTIPLE_VALUES);

            expect(writer.lastMessage).toMatch(OUTPUT.MULTIPLE_VALUES);
        });
    });
});
