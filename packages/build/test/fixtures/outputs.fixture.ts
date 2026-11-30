
// The account module has no imports, so its local code equals the original code
const accountLocal = [
    'export {getBalance};',
    'async function getBalance(id){return 0;}',
    'export {deposit};',
    'async function deposit(id,amount){return amount;}'
].join('\n');

// The private deposit procedure can't be called remotely
const accountRemote = [
    'export {getBalance};',
    'async function getBalance(id){return __run(\'domain/getBalance\',\'0.0.0\',{\'id\':id},this);}',
    'export {deposit};',
    'async function deposit(id,amount){throw new ProcedureNotAccessible(\'domain/deposit\',\'0.0.0\');}'
].join('\n');

// The segmented procedure is imported from the remote module
const transferLocal = [
    'import {getBalance} from \'./account.remote.js\';',
    'export {transfer};',
    'async function transfer(from,to,amount){return getBalance(from);}'
].join('\n');

// Within the bank segment, the segmented procedure is imported from the segment module
const paymentBank = [
    'import {getBalance} from \'./account.bank.js\';',
    'export {pay};',
    'async function pay(id,amount){return getBalance(id);}'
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

// The report module is only traced through the re-export, so its original code is kept
const reportLocal = [
    'export {createReport};',
    'async function createReport(title){return title;}',
    'export {REPORT_TYPE};',
    'const REPORT_TYPE=\'pdf\';'
].join('\n');

const reportingIndexRemote = [
    'export {createReport};',
    'async function createReport(title){return __run(\'domain/reporting/createReport\',\'0.0.0\',{\'title\':title},this);}'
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
    ACCOUNT_LOCAL: accountLocal,
    ACCOUNT_REMOTE: accountRemote,
    TRANSFER_LOCAL: transferLocal,
    PAYMENT_BANK: paymentBank,
    PAYMENT_REMOTE: paymentRemote,
    STATEMENT_LOCAL: statementLocal,
    REPORT_LOCAL: reportLocal,
    REPORTING_INDEX_REMOTE: reportingIndexRemote,
    BANK_SEGMENT: bankSegment
};
