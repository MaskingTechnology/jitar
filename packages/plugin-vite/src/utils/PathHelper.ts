
const PACKAGES_PATH = '/node_modules/';
const SCRIPT_EXTENSION_PATTERN = /\.([cm]?)[jt]sx?$/;

export default class PathHelper
{
    isRelative(filename: string): boolean
    {
        return filename.startsWith('./') || filename.startsWith('../');
    }

    isScript(filename: string): boolean
    {
        return SCRIPT_EXTENSION_PATTERN.test(filename);
    }

    isPackageFile(filename: string): boolean
    {
        return filename.includes(PACKAGES_PATH);
    }

    isInsideFolder(filename: string, folder: string): boolean
    {
        const prefix = folder.endsWith('/') ? folder : `${folder}/`;

        return filename.startsWith(prefix);
    }

    containsFolder(parent: string, folder: string): boolean
    {
        return this.isInsideFolder(`${folder}/`, parent);
    }

    toCompiledFilename(filename: string): string
    {
        return filename.replace(SCRIPT_EXTENSION_PATTERN, '.$1js');
    }

    assureExtension(filename: string): string
    {
        return filename.endsWith('.js') ? filename : `${filename}.js`;
    }
}
