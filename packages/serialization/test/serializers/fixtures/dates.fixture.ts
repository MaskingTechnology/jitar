
const DATE_TIME_STRING = '2021-01-01T00:00:00.000Z';

const fixedDate = new Date(DATE_TIME_STRING);

const serializedFixedDate = { serialized: true, name: 'Date', value: DATE_TIME_STRING };

// An invalid date has no ISO string, so it's serialized with a null value
const invalidDate = new Date('nope');
const serializedInvalidDate = { serialized: true, name: 'Date', value: null };

const nonObject = 42;
const nonDate = new Map();
const notSerialized = { name: 'Date', value: DATE_TIME_STRING };
const invalidName = { serialized: true, name: 'Map', value: DATE_TIME_STRING };
const invalidDateValue = { serialized: true, name: 'Date', value: true };
const invalidDateString = { serialized: true, name: 'Date', value: 'hello' };

export const DATES =
{
    FIXED: fixedDate,
    FIXED_SERIALIZED: serializedFixedDate,
    INVALID: invalidDate,
    INVALID_SERIALIZED: serializedInvalidDate,
    NON_OBJECT: nonObject,
    NON_DATE: nonDate,
    NOT_SERIALIZED: notSerialized,
    INVALID_NAME: invalidName,
    INVALID_DATE_VALUE: invalidDateValue,
    INVALID_DATE_STRING: invalidDateString
};
