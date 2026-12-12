
// The segmented procedure is imported from the remote module
const transferLocal = [
    'import {getBalance} from \'./account.remote.js\';',
    'export {transfer};',
    'async function transfer(from,to,amount){ return getBalance(from); }'
].join('\n');

// Within the bank segment, the segmented procedure is imported from the segment module
const paymentBank = [
    'import {getBalance} from \'./account.bank.js\';',
    'export {pay};',
    'async function pay(id,amount){ return getBalance(id); }'
].join('\n');

const paymentRemote = [
    'export {pay};',
    'async function pay(id,amount){return __run(\'domain/pay\',\'0.0.0\',{\'id\':id,\'amount\':amount},this);}'
].join('\n');

// The statement module has no implementations, so it never has a remote module
const statementLocal = [
    'export {Statement};',
    'class Statement{}'
].join('\n');

const bankSegment = [
    'import {Segment,Class,Procedure,Implementation,Version,NamedParameter,ArrayParameter,ObjectParameter} from \'jitar\';',
    'import {getBalance as $1,deposit as $2} from \'./domain/account.bank.js\';',
    'import {pay as $3} from \'./domain/payment.bank.js\';',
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
    TRANSFER_LOCAL: transferLocal,
    PAYMENT_BANK: paymentBank,
    PAYMENT_REMOTE: paymentRemote,
    STATEMENT_LOCAL: statementLocal,
    BANK_SEGMENT: bankSegment
};
