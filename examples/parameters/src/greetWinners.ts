
// The same goes for the variables of a destructured array parameter.

export default async function greetWinners([first, second]: string[]): Promise<string>
{
    return `Congratulations ${first}, and well done ${second}!`;
}
