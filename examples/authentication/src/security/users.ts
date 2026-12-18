
import type User from './User';

// Fixed tokens keep this example simple. Never do this in a real application,
// but use an identity provider that creates and verifies the tokens.

const users = new Map<string, User>([
    ['john-token', { name: 'John', role: 'author' }],
    ['jane-token', { name: 'Jane', role: 'admin' }]
]);

export default users;
