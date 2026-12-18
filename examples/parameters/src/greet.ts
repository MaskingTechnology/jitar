
// A parameter with a default value is optional.

export default async function greet(name = 'World'): Promise<string>
{
    return `Hello, ${name}!`;
}
