
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

type Package =
{
    version: string;
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
};

const packageRootUrl = new URL('../../', import.meta.url);
const templateRootUrl = new URL('templates/', packageRootUrl);

function readPackage(folderUrl: URL): Package
{
    const content = readFileSync(new URL('package.json', folderUrl), 'utf-8');

    return JSON.parse(content);
}

function readTemplate(name: string)
{
    const { dependencies, devDependencies } = readPackage(new URL(`${name}/`, templateRootUrl));

    return {
        name,
        jitarRange: dependencies?.['jitar'],
        pluginRange: devDependencies?.['@jitar/plugin-vite']
    };
}

// Combines the major and minor version into a number that can be compared, e.g. '^0.14.2' becomes 14
function getRelease(version = ''): number
{
    const [major, minor] = version.replace('^', '').split('.').map(Number);

    return major * 1000 + minor;
}

const templates = readdirSync(fileURLToPath(templateRootUrl), { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => readTemplate(entry.name));

export const TEMPLATES =
{
    ALL: templates,
    WITH_PLUGIN: templates.filter(template => template.pluginRange !== undefined),
    PACKAGE_RELEASE: getRelease(readPackage(packageRootUrl).version),
    getRelease
};
