
import type { ESClass, ESFunction } from '@jitar/analysis';

import { Segment, SegmentClass, SegmentImplementation, SegmentModule } from '../../../../src/source';
import { SegmentProcedure } from '../../../../src/source/segment';

import { FILENAMES } from './filenames.fixture';
import { MODULES } from './modules.fixture';

const getBalanceModel = MODULES.ACCOUNT.model.getFunction('getBalance') as ESFunction;
const depositModel = MODULES.ACCOUNT.model.getFunction('deposit') as ESFunction;
const statementModel = MODULES.ACCOUNT.model.getClass('Statement') as ESClass;
const transferModel = MODULES.TRANSFER.model.getFunction('transfer') as ESFunction;

function createImplementation(segment: Segment, module: SegmentModule, implementation: SegmentImplementation): void
{
    module.addMember(implementation);

    segment.setProcedure(new SegmentProcedure(implementation.fqn, [implementation]));
}

// Contains the account module with a public and a private implementation,
// and the transfer module that imports one of the account implementations
const bankSegment = new Segment('bank');
const bankAccountModule = new SegmentModule(FILENAMES.ACCOUNT, 'domain', { getBalance: { access: 'public' }, deposit: {} }, true);
const bankTransferModule = new SegmentModule(FILENAMES.TRANSFER, 'domain', { transfer: { access: 'public' } }, true);

createImplementation(bankSegment, bankAccountModule, new SegmentImplementation('$1', 'getBalance', 'domain/getBalance', 'public', '0.0.0', getBalanceModel));
createImplementation(bankSegment, bankAccountModule, new SegmentImplementation('$2', 'deposit', 'domain/deposit', 'private', '0.0.0', depositModel));
createImplementation(bankSegment, bankTransferModule, new SegmentImplementation('$3', 'transfer', 'domain/transfer', 'public', '0.0.0', transferModel));

bankSegment.setModule(bankAccountModule);
bankSegment.setModule(bankTransferModule);

// Contains the account module with a public implementation that is also part of the bank segment
const auditSegment = new Segment('audit');
const auditAccountModule = new SegmentModule(FILENAMES.ACCOUNT, 'domain', { getBalance: { access: 'public' } }, true);

createImplementation(auditSegment, auditAccountModule, new SegmentImplementation('$1', 'getBalance', 'domain/getBalance', 'public', '0.0.0', getBalanceModel));

auditSegment.setModule(auditAccountModule);

// Contains the account module with a class only, so it has no implementations
const reportingSegment = new Segment('reporting');
const reportingAccountModule = new SegmentModule(FILENAMES.ACCOUNT, 'domain', { Statement: {} }, true);
const statementClass = new SegmentClass('$1', 'Statement', 'domain/Statement', statementModel);

reportingAccountModule.addMember(statementClass);
reportingSegment.setClass(statementClass);
reportingSegment.setModule(reportingAccountModule);

export const SEGMENTS =
{
    BANK: bankSegment,
    AUDIT: auditSegment,
    REPORTING: reportingSegment
};
