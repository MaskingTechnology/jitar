
import { File } from '@jitar/sourcing';

export const FILES =
{
    HTML: new File('index.html', 'text/html', Buffer.from('Hello, world!')),
    DIR_HTML: new File('dir/index.html', 'text/html', Buffer.from('Hello, directory!')),
    HOME: new File('home.html', 'text/html', Buffer.from('Hello, home!')),
    PNG: new File('logo.png', 'image/png', Buffer.from('Fake image')),
    REMOTE: new File('remote.txt', 'text/plain', 'Hello, remote!')
};
