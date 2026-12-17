
const paymentRemote = [
    'export {pay};',
    'async function pay(id,amount){return __run(\'domain/pay\',\'0.0.0\',{\'id\':id,\'amount\':amount},this);}'
].join('\n');

const bankSegment = [
    'import {Segment,Class,Procedure,Implementation,Version,NamedParameter,ArrayParameter,ObjectParameter} from \'jitar\';',
    'import {getBalance as $1,deposit as $2} from \'./domain/account.js\';',
    'import {pay as $3} from \'./domain/payment.js\';',
    'export {segment as default};',
    'const segment=new Segment("bank")',
    '\t.addProcedure(new Procedure("domain/getBalance")',
    '\t\t.addImplementation(new Implementation(new Version(0, 0, 0), "public", [new NamedParameter("id", false)], $1))',
    '\t)',
    '\t.addProcedure(new Procedure("domain/deposit")',
    '\t\t.addImplementation(new Implementation(new Version(0, 0, 0), "private", [new NamedParameter("id", false), new NamedParameter("amount", false)], $2))',
    '\t)',
    '\t.addProcedure(new Procedure("domain/pay")',
    '\t\t.addImplementation(new Implementation(new Version(0, 0, 0), "public", [new NamedParameter("id", false), new NamedParameter("amount", false)], $3))',
    '\t);'
].join('\n');

export const OUTPUTS =
{
    PAYMENT_REMOTE: paymentRemote,
    BANK_SEGMENT: bankSegment
};
