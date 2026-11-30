
const domainFile = 'domain.json';
const shopFile = 'shop.json';
const invalidJsonFile = 'invalid.json';
const missingFile = 'missing.json';

// Lists a module without extension, a module with extension and a module with the Windows path separator
const domainContent = JSON.stringify(['./domain/account', 'domain/payment.js', '.\\domain\\transfer']);

// Lists a source folder
const shopContent = JSON.stringify(['./shop']);

const invalidJsonContent = '["./domain/account"';

export const RESOURCE_FILES =
{
    DOMAIN: domainFile,
    SHOP: shopFile,
    INVALID_JSON: invalidJsonFile,
    MISSING: missingFile
};

export const RESOURCE_CONTENTS =
{
    [domainFile]: domainContent,
    [shopFile]: shopContent,
    [invalidJsonFile]: invalidJsonContent
};
