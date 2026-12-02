
import ESMethod from './ESMethod';

export default class ESGeneratorMethod extends ESMethod
{
    clone(): ESGeneratorMethod
    {
        const parameters = this.parameters.map(parameter => parameter.clone());
        const body = this.body.clone();

        return new ESGeneratorMethod(this.identifier, this.isStatic, this.isPrivate, parameters, body, this.isAsync);
    }

    toString(): string
    {
        const prefix = this.isStatic ? 'static ' : '';
        const hash = this.isPrivate ? '#' : '';
        const async = this.isAsync ? 'async ' : '';
        const parameters = this.parameters.map((parameter) => parameter.toString());
        const body = this.body.toString();

        return `${prefix}${async}*${hash}${this.identifier}(${parameters.join(',')})${body}`;
    }
}
