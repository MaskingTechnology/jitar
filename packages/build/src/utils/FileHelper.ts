
import MissingExtension from './errors/MissingExtension';

const DEFAULT_EXTENSION = 'js';
const PARENT_PART = '..';
const EXTENSION_PATTERN = /\.js$/;
const APPLICATION_MODULE_INDICATORS = ['.', '/'];

export default class FileHelper
{
    translatePath(filename: string)
    {
        const parts = filename.split('/');
        const translated = [];

        for (const part of parts)
        {
            switch (part)
            {
                case '':
                case '.':
                    continue;
                
                case '..':
                    this.#translateParentPart(translated);
                    continue;
            }

            translated.push(part);
        }

        return translated.join('/');
    }

    #translateParentPart(translated: string[]): void
    {
        // Parent references above the root are kept, otherwise the path would point to another file.

        const last = translated.at(-1);

        if (last === undefined || last === PARENT_PART)
        {
            translated.push(PARENT_PART);

            return;
        }

        translated.pop();
    }

    makePathRelative(absoluteFilename: string, relativeToPath: string): string
    {
        if (relativeToPath === '')
        {
            return `./${absoluteFilename}`;
        }
        
        const absoluteFilenameParts = absoluteFilename.split('/');
        const relativeToParts = relativeToPath.split('/');

        while (absoluteFilenameParts.length > 0
            && relativeToParts.length > 0
            && absoluteFilenameParts[0] === relativeToParts[0])
        {
            absoluteFilenameParts.shift();
            relativeToParts.shift();
        }

        const relativePath = relativeToParts.map(() => '..').join('/');

        const prefix = relativeToParts.length > 0 ? relativePath : '.';
        const suffix = absoluteFilenameParts.join('/');

        return `${prefix}/${suffix}`;
    }

    makePathAbsolute(relativeFilename: string, relativeToPath: string, prefix = '/'): string
    {
        const fullPath = relativeToPath !== ''
            ? `${relativeToPath}/${relativeFilename}`
            : relativeFilename;

        const translated = this.translatePath(fullPath);

        return `${prefix}${translated}`;
    }

    extractPath(filename: string)
    {
        return filename.split('/').slice(0, -1).join('/');
    }

    extractFilename(filename: string)
    {
        return filename.split('/').pop();
    }

    assureExtension(filename: string): string
    {
        return filename.endsWith(`.${DEFAULT_EXTENSION}`) ? filename : `${filename}.${DEFAULT_EXTENSION}`;
    }

    addSubExtension(filename: string, subExtension: string): string
    {
        // Without the extension the filename wouldn't change, and the sub module would overwrite the original.

        if (EXTENSION_PATTERN.test(filename) === false)
        {
            throw new MissingExtension(filename);
        }

        return filename.replace(EXTENSION_PATTERN, `.${subExtension}.${DEFAULT_EXTENSION}`);
    }

    isApplicationModule(from: string): boolean
    {
        return APPLICATION_MODULE_INDICATORS.some(indicator => from.startsWith(indicator));
    }
}
