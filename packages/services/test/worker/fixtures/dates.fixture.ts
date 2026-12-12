
const isoDate = '2026-01-01T00:00:00.000Z';

export const DATES =
{
    PLAIN: new Date(isoDate),
    SERIALIZED: { serialized: true, name: 'Date', value: isoDate }
};
