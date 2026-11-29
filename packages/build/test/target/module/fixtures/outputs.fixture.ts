
const greetingCommon = [
    'export {greet as default};',
    'async function greet(name){return\'Hello \'+name;}'
].join('\n');

// The account module has no imports, so the common and segment modules are equal
const accountLocal = [
    'export {getBalance};',
    'async function getBalance(id){return 0;}',
    'export {deposit};',
    'async function deposit(id,amount){return amount;}',
    'export {Statement};',
    'class Statement{}'
].join('\n');

const accountRemote = [
    'export {getBalance};',
    'async function getBalance(id){return __run(\'domain/getBalance\',\'0.0.0\',{\'id\':id},this);}',
    'export {deposit};',
    'async function deposit(id,amount){throw new ProcedureNotAccessible(\'domain/deposit\',\'0.0.0\');}'
].join('\n');

const transferCommon = [
    'import {getBalance} from \'./account.remote.js\';',
    'export {transfer};',
    'async function transfer(from,to,amount){return getBalance(from);}'
].join('\n');

const transferBank = [
    'import {getBalance} from \'./account.bank.js\';',
    'export {transfer};',
    'async function transfer(from,to,amount){return getBalance(from);}'
].join('\n');

const transferRemote = [
    'export {transfer};',
    'async function transfer(from,to,amount){return __run(\'domain/transfer\',\'0.0.0\',{\'from\':from,\'to\':to,\'amount\':amount},this);}'
].join('\n');

const pageCommon = [
    'import {getBalance} from \'../domain/account.remote.js\';',
    'export {show};',
    'async function show(id){return getBalance(id);}'
].join('\n');

export const OUTPUTS =
{
    GREETING_COMMON: greetingCommon,
    ACCOUNT_LOCAL: accountLocal,
    ACCOUNT_REMOTE: accountRemote,
    TRANSFER_COMMON: transferCommon,
    TRANSFER_BANK: transferBank,
    TRANSFER_REMOTE: transferRemote,
    PAGE_COMMON: pageCommon
};
