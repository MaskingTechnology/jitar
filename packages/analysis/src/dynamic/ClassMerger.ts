
import { ESClass, type ESClassElement } from '../model';

export default class ClassMerger
{
    merge(model: ESClass, parent: ESClass): ESClass
    {
        // Without its own constructor, a class inherits the constructor of its parent
        const construct = model.construct ?? parent.construct;
        const constructors = construct !== undefined ? [construct] : [];
        const fields = this.#mergeElements(model.fields, parent.fields);
        const methods = this.#mergeElements(model.methods, parent.methods);
        const getters = this.#mergeElements(model.getters, parent.getters);
        const setters = this.#mergeElements(model.setters, parent.setters);
        
        const elements = [...fields, ...constructors, ...methods, ...getters, ...setters];

        return new ESClass(model.identifier, parent.identifier, elements);
    }

    #mergeElements<T extends ESClassElement>(model: T[], parent: T[]): T[]
    {
        const elements = new Map<string, T>();

        parent.forEach(element => elements.set(element.key, element));
        model.forEach(element => elements.set(element.key, element));

        return [...elements.values()];
    }
}
