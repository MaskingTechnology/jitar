
import type Module from '../types/Module';

interface ModuleImporter
{
    import(specifier: string): Promise<Module>;
}

export default ModuleImporter;
