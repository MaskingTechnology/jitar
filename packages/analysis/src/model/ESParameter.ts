
import ESBindingElement from './ESBindingElement';

export default class ESParameter extends ESBindingElement
{
    clone(): ESParameter
    {
        const binding = this.binding.clone();
        const initializer = this.initializer?.clone();

        return new ESParameter(binding, initializer);
    }
}
