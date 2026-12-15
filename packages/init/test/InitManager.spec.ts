
import { describe, expect, it } from 'vitest';

import InvalidName from '../src/errors/InvalidName';
import UnknownTemplate from '../src/errors/UnknownTemplate';

import { INIT_MANAGERS, VALUES } from './fixtures';

const initManager = INIT_MANAGERS.GENERAL;

describe('InitManager', () =>
{
    describe('.init(projectName, templateName, rootPath)', () =>
    {
        // TODO: Add tests for copying a template. The templates can't be found from the source yet.

        it('should accept a project name with digits', async () =>
        {
            // The template is checked after the project name, so this error shows that the name is accepted

            const promise = initManager.init(VALUES.PROJECT_NAME_WITH_DIGITS, VALUES.UNKNOWN_TEMPLATE);

            await expect(promise).rejects.toStrictEqual(new UnknownTemplate(VALUES.UNKNOWN_TEMPLATE));
        });

        it('should throw an error when the project name contains a space', async () =>
        {
            const promise = initManager.init(VALUES.PROJECT_NAME_WITH_SPACE, VALUES.UNKNOWN_TEMPLATE);

            await expect(promise).rejects.toStrictEqual(new InvalidName(VALUES.PROJECT_NAME_WITH_SPACE, 'project'));
        });

        it('should throw an error when the project name contains a slash', async () =>
        {
            const promise = initManager.init(VALUES.PROJECT_NAME_WITH_SLASH, VALUES.UNKNOWN_TEMPLATE);

            await expect(promise).rejects.toStrictEqual(new InvalidName(VALUES.PROJECT_NAME_WITH_SLASH, 'project'));
        });

        it('should throw an error when the project name is empty', async () =>
        {
            const promise = initManager.init(VALUES.EMPTY_PROJECT_NAME, VALUES.UNKNOWN_TEMPLATE);

            await expect(promise).rejects.toStrictEqual(new InvalidName(VALUES.EMPTY_PROJECT_NAME, 'project'));
        });

        it('should throw an error when the template name is invalid', async () =>
        {
            const promise = initManager.init(VALUES.PROJECT_NAME, VALUES.INVALID_TEMPLATE);

            await expect(promise).rejects.toStrictEqual(new InvalidName(VALUES.INVALID_TEMPLATE, 'template'));
        });

        it('should throw an error when the template does not exist', async () =>
        {
            const promise = initManager.init(VALUES.PROJECT_NAME, VALUES.UNKNOWN_TEMPLATE);

            await expect(promise).rejects.toStrictEqual(new UnknownTemplate(VALUES.UNKNOWN_TEMPLATE));
        });
    });
});
