
// Realistic modules (as the build reads them after compilation) and code that
// is easy to break when it's regenerated instead of taken from the source.

export const ROUND_TRIPS =
{
    MIDDLEWARE:
`
import { Request, Response } from 'jitar';

export default class LoggingMiddleware
{
    #logger;

    constructor(logger = console)
    {
        this.#logger = logger;
    }

    async handle(request, next)
    {
        const start = Date.now();
        const response = await next();

        // Log the duration of every request
        this.#logger.info(\`\${request.fqn} took \${Date.now() - start}ms\`);

        return response;
    }
}
`,
    DATA_CLASS:
`
export class Account
{
    static #count = 0;

    #id;
    name;
    balance = 0;

    static { Account.#count = 0; }

    constructor(id, name)
    {
        this.#id = id;
        this.name = name;
        Account.#count++;
    }

    get id() { return this.#id; }

    set id(value) { throw new Error('The id is read only'); }

    static get count() { return Account.#count; }

    *entries() { yield ['name', this.name]; yield ['balance', this.balance]; }

    toJSON() { return { id: this.#id, name: this.name, balance: this.balance }; }
}

export default Account;
`,
    PROCEDURES:
`
import { getData } from './getData.js';
import database, * as all from './database.js';

export async function createReport({ from, to: until = new Date() }, [first, ...others], ...options)
{
    const data = await getData(from, until);

    return data.filter(item => item.date >= from && item.date <= until)
               .map(({ name, value }) => ({ name, value: value * 2 }));
}

export const createStatistics = async (data) =>
{
    const total = data.reduce((sum, item) => sum + item.value, 0);

    return { total, average: total / data.length };
};

export default async function () { return import('./lazy.js').then(module => module.run()); }
`,
    SEMICOLON_LESS:
`
const f = value => () => value
const a = f
(1)()
let c = 1
++c
const d = [1, 2]
[0]
export { a, c, d }
`,
    OPERATORS:
`
export function compute(a, r, obj, key)
{
    const negative = a - -1;
    const positive = a + +1;
    const isRegex = /x+/g instanceof RegExp;
    const division = a / 2 / 3;
    const exponent = 2 ** -a;
    delete obj[key];
    void 0;
    return typeof a === 'number' ? negative : obj?.value ?? positive;
}
`,
    STRINGS:
`
const quote = "it's";
const template = \`outer \${\`inner \${quote} it's\`} done\`;
const escaped = 'a \\'quoted\\' value';
const regex = /["'\`]/;
export { quote, template, escaped, regex };
`,
    COMMENTS:
`
/* Leading block comment */
export function commented(/* inline */ value) // trailing comment
{
    // A comment in the body
    return value /* inside an expression */ + 1; // after the statement
}
`
};
