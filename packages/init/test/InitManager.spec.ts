
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import InvalidName from '../src/errors/InvalidName';
import ProjectAlreadyExists from '../src/errors/ProjectAlreadyExists';
import UnknownTemplate from '../src/errors/UnknownTemplate';

import { INIT_MANAGERS, testDirectory, VALUES } from './fixtures';

const initManager = INIT_MANAGERS.GENERAL;

beforeEach(() =>
{
    testDirectory.create();
});

afterEach(() =>
{
    testDirectory.remove();
});

describe('InitManager', () =>
{
    describe('.init(projectName, templateName, rootPath)', () =>
    {
        it.each(VALUES.TEMPLATES)('should create a project from the %s template', async templateName =>
        {
            await initManager.init(VALUES.PROJECT_NAME, templateName, testDirectory.path);

            expect(testDirectory.has('my-app/package.json')).toBeTruthy();
            expect(testDirectory.has('my-app/jitar.json')).toBeTruthy();
            expect(testDirectory.has('my-app/services/standalone.json')).toBeTruthy();
        });

        it.each(VALUES.TEMPLATES)('should rename the ignore file of the %s template', async templateName =>
        {
            await initManager.init(VALUES.PROJECT_NAME, templateName, testDirectory.path);

            expect(testDirectory.read('my-app/.gitignore')).toContain('node_modules');
            expect(testDirectory.has('my-app/gitignore')).toBeFalsy();
        });

        it('should create a project in the working directory by default', async () =>
        {
            testDirectory.enter();

            await initManager.init(VALUES.PROJECT_NAME, VALUES.TEMPLATE);

            expect(testDirectory.has('my-app/package.json')).toBeTruthy();
        });

        it('should accept a project name with digits', async () =>
        {
            await initManager.init(VALUES.PROJECT_NAME_WITH_DIGITS, VALUES.TEMPLATE, testDirectory.path);

            expect(testDirectory.has('2nd-app2/package.json')).toBeTruthy();
        });

        it('should create a project in an existing empty folder', async () =>
        {
            testDirectory.addFolder(VALUES.PROJECT_NAME);

            await initManager.init(VALUES.PROJECT_NAME, VALUES.TEMPLATE, testDirectory.path);

            expect(testDirectory.has('my-app/package.json')).toBeTruthy();
        });

        it('should throw an error and keep the files when the project folder is not empty', async () =>
        {
            testDirectory.addFolder(VALUES.PROJECT_NAME);
            testDirectory.addFile('my-app/package.json', VALUES.FILE_CONTENT);

            const promise = initManager.init(VALUES.PROJECT_NAME, VALUES.TEMPLATE, testDirectory.path);

            const projectLocation = path.join(testDirectory.path, VALUES.PROJECT_NAME);

            await expect(promise).rejects.toStrictEqual(new ProjectAlreadyExists(projectLocation));
            expect(testDirectory.list('my-app')).toEqual(['package.json']);
            expect(testDirectory.read('my-app/package.json')).toBe(VALUES.FILE_CONTENT);
        });

        it('should throw an error when the project name contains a space', async () =>
        {
            const promise = initManager.init(VALUES.PROJECT_NAME_WITH_SPACE, VALUES.UNKNOWN_TEMPLATE, testDirectory.path);

            await expect(promise).rejects.toStrictEqual(new InvalidName(VALUES.PROJECT_NAME_WITH_SPACE, 'project'));
        });

        it('should throw an error when the project name contains a slash', async () =>
        {
            const promise = initManager.init(VALUES.PROJECT_NAME_WITH_SLASH, VALUES.UNKNOWN_TEMPLATE, testDirectory.path);

            await expect(promise).rejects.toStrictEqual(new InvalidName(VALUES.PROJECT_NAME_WITH_SLASH, 'project'));
        });

        it('should throw an error when the project name is empty', async () =>
        {
            const promise = initManager.init(VALUES.EMPTY_PROJECT_NAME, VALUES.UNKNOWN_TEMPLATE, testDirectory.path);

            await expect(promise).rejects.toStrictEqual(new InvalidName(VALUES.EMPTY_PROJECT_NAME, 'project'));
        });

        it('should throw an error when the template name is invalid', async () =>
        {
            const promise = initManager.init(VALUES.PROJECT_NAME, VALUES.INVALID_TEMPLATE, testDirectory.path);

            await expect(promise).rejects.toStrictEqual(new InvalidName(VALUES.INVALID_TEMPLATE, 'template'));
        });

        it('should throw an error when the template does not exist', async () =>
        {
            const promise = initManager.init(VALUES.PROJECT_NAME, VALUES.UNKNOWN_TEMPLATE, testDirectory.path);

            await expect(promise).rejects.toStrictEqual(new UnknownTemplate(VALUES.UNKNOWN_TEMPLATE));
        });
    });
});
