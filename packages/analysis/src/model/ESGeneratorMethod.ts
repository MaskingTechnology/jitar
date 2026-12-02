
import ESMethod from './ESMethod';

export default class ESGeneratorMethod extends ESMethod
{
    clone(): ESGeneratorMethod
    {
        const parameters = this.parameters.map(parameter => parameter.clone());
        const body = this.body.clone();

        return new ESGeneratorMethod(this.identifier, this.visibility, this.location, parameters, body, this.isAsync);
    }

    toString(): string
    {
        const location = this.location === 'static' ? 'static ' : '';
        const visibility = this.visibility === 'private' ? '#' : '';
        const prefix = this.isAsync ? 'async ' : '';
        const parameters = this.parameters.map((parameter) => parameter.toString());
        const body = this.body.toString();

        return `${location}${prefix}*${visibility}${this.identifier}(${parameters.join(',')})${body}`;
    }
}
