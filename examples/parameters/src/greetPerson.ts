
import Person from './Person';

// A class instance is sent in its serialized form, so Jitar can construct it.

export default async function greetPerson(person: Person): Promise<string>
{
    const isPerson = person instanceof Person;

    return `Hello ${person.name}, you are ${person.age} years old! (instance of Person: ${isPerson})`;
}
