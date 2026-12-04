
import { BadRequest, Forbidden, NotFound, NotImplemented, PaymentRequired, Teapot, Unauthorized } from '@jitar/errors';

export const ERRORS =
{
    BAD_REQUEST: new BadRequest('Bad request'),
    FORBIDDEN: new Forbidden('Forbidden'),
    NOT_FOUND: new NotFound('Not found'),
    NOT_IMPLEMENTED: new NotImplemented('Not implemented'),
    PAYMENT_REQUIRED: new PaymentRequired('Payment required'),
    TEAPOT: new Teapot('Teapot'),
    UNAUTHORIZED: new Unauthorized('Unauthorized'),
    GENERIC: new Error('Generic'),
    CONNECT: new Error('Connect failed'),
    DISCONNECT: new Error('Disconnect failed'),
    HEALTH: new Error('Health failed'),
    START: new Error('Start failed'),
    RUN: new Error('Run failed')
};
