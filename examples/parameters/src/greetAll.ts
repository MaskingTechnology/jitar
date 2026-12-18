
// A rest parameter collects all remaining values in an array.

export default async function greetAll(greeting: string, ...names: string[]): Promise<string>
{
    return `${greeting}, ${names.join(' and ')}!`;
}
