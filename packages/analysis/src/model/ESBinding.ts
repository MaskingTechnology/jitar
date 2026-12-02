
export default abstract class ESBinding
{
    // The names of all variables declared by the binding
    abstract get identifiers(): string[];

    abstract clone(): ESBinding;
    
    abstract toString(): string;
}
