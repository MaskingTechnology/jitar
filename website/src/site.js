
const SVG_NS = 'http://www.w3.org/2000/svg';
const RESUME_THRESHOLD = 250;
const RESUME_DELTA = 16;

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/* ==========================================================================
   Animation clock

   Drives an animation loop that only advances while its element is on
   screen and the page is visible, so off-screen animations cost nothing.
   ========================================================================== */

class Clock
{
    #active = false;
    #inView = false;
    #pending = [];

    constructor(element)
    {
        const observer = new IntersectionObserver(([entry]) =>
        {
            this.#inView = entry.isIntersecting;
            this.#update();
        }, { threshold: 0.1 });

        observer.observe(element);

        document.addEventListener('visibilitychange', () => this.#update());
    }

    frame()
    {
        return new Promise((resolve) =>
        {
            requestAnimationFrame(() =>
            {
                if (this.#active)
                {
                    resolve();
                    return;
                }

                this.#pending.push(resolve);
            });
        });
    }

    async tween(duration, update)
    {
        let elapsed = 0;
        let last = performance.now();

        while (elapsed < duration)
        {
            await this.frame();

            const now = performance.now();
            const delta = now - last;

            elapsed += delta > RESUME_THRESHOLD ? RESUME_DELTA : delta;
            last = now;

            if (update(Math.min(elapsed / duration, 1)) === false)
            {
                return false;
            }
        }

        return true;
    }

    wait(duration)
    {
        return this.tween(duration, () => true);
    }

    #update()
    {
        this.#active = this.#inView && document.visibilityState === 'visible';

        if (this.#active === false)
        {
            return;
        }

        const pending = this.#pending;
        this.#pending = [];

        pending.forEach((resolve) => resolve());
    }
}

function easeInOut(t)
{
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function travel(clock, packet, path, duration, options = {})
{
    const length = path.getTotalLength();
    const reverse = options.reverse ?? false;
    const proceed = options.proceed ?? (() => true);

    packet.classList.add('is-visible');

    return clock.tween(duration, (t) =>
    {
        if (proceed() === false)
        {
            return false;
        }

        const progress = easeInOut(t);
        const point = path.getPointAtLength(length * (reverse ? 1 - progress : progress));

        packet.setAttribute('cx', point.x);
        packet.setAttribute('cy', point.y);

        return true;
    });
}

function svg(tag, attributes = {}, parent = undefined)
{
    const element = document.createElementNS(SVG_NS, tag);

    for (const [name, value] of Object.entries(attributes))
    {
        element.setAttribute(name, value);
    }

    parent?.appendChild(element);

    return element;
}

/* ==========================================================================
   Hero: a single remote call
   ========================================================================== */

async function animateCall(root)
{
    const get = (id) => root.querySelector(`#${id}`);

    const callLine = get('call-line');
    const execLine = get('call-exec');
    const output = get('call-output');
    const requestPath = get('call-request');
    const responsePath = get('call-response');
    const requestLabel = get('call-request-label');
    const responseLabel = get('call-response-label');
    const requestPacket = get('call-packet-request');
    const responsePacket = get('call-packet-response');

    const toggle = (element, visible) => element.classList.toggle('is-visible', visible);
    const clock = new Clock(root);

    while (true)
    {
        [callLine, execLine, output, requestLabel, responseLabel].forEach((element) => toggle(element, false));

        await clock.wait(800);
        toggle(callLine, true);

        await clock.wait(550);
        toggle(requestLabel, true);
        await travel(clock, requestPacket, requestPath, 1150);
        toggle(requestPacket, false);

        toggle(execLine, true);
        await clock.wait(750);

        toggle(execLine, false);
        toggle(responseLabel, true);
        await travel(clock, responsePacket, responsePath, 1150);
        toggle(responsePacket, false);

        toggle(callLine, false);
        toggle(output, true);
        await clock.wait(2800);
    }
}

/* ==========================================================================
   Build: local versus remote calls
   ========================================================================== */

// In development the moving module sits next to its caller; in deployment it
// moves into its own segment. The offset is relative to its deployment position.

const BUILD_SOURCE_OFFSET = -150;
const BUILD_MOVE_DURATION = 900;

function setBuildPhase(root, phase)
{
    root.classList.toggle('built', phase === 'build');

    document.querySelectorAll('.build-legend li').forEach((item) =>
    {
        item.classList.toggle('active', item.dataset.phase === phase);
    });
}

function placeMovingModule(root, offset)
{
    const moving = root.querySelector('#build-moving');
    const remotePath = root.querySelector('#build-remote');
    const x1 = 190;
    const y1 = 118;
    const x2 = 390 + offset;
    const y2 = 178;
    const middle = (x1 + x2) / 2;

    moving.setAttribute('transform', `translate(${offset} 0)`);
    remotePath.setAttribute('d', `M${x1} ${y1} C ${middle} ${y1}, ${middle} ${y2}, ${x2} ${y2}`);
}

function moveModule(clock, root, from, to)
{
    return clock.tween(BUILD_MOVE_DURATION, (t) =>
    {
        placeMovingModule(root, from + (to - from) * easeInOut(t));

        return true;
    });
}

async function animateBuild(root)
{
    const remotePath = root.querySelector('#build-remote');
    const localPath = root.querySelector('#build-local');
    const remotePacket = root.querySelector('#build-packet');
    const localPacket = svg('circle', { class: 'packet packet-response', r: 5.5 }, root);

    const clock = new Clock(root);

    setBuildPhase(root, 'source');
    placeMovingModule(root, BUILD_SOURCE_OFFSET);

    while (true)
    {
        await clock.wait(2600);

        setBuildPhase(root, 'build');
        await moveModule(clock, root, BUILD_SOURCE_OFFSET, 0);
        await clock.wait(400);

        for (let round = 0; round < 3; round++)
        {
            await travel(clock, localPacket, localPath, 650);
            localPacket.classList.remove('is-visible');

            await travel(clock, remotePacket, remotePath, 1100);
            remotePacket.classList.remove('is-visible');

            await clock.wait(350);
        }

        await clock.wait(600);

        setBuildPhase(root, 'source');
        await moveModule(clock, root, 0, BUILD_SOURCE_OFFSET);
    }
}

/* ==========================================================================
   Topology explorer
   ========================================================================== */

const CHIP_WIDTH = 210;
const CHIP_HEIGHT = 44;

const SEGMENTS = {
    catalog: { name: 'catalog', fn: 'getProducts' },
    orders: { name: 'orders', fn: 'placeOrder' },
    account: { name: 'account', fn: 'login' }
};

const NODES = {
    'browser': { x: 16, y: 160, w: 132, h: 70, title: 'Browser', sub: 'web app', kind: 'browser' },
    'standalone': { x: 300, y: 60, w: 400, h: 270, title: 'standalone', sub: ':3000' },
    'gateway': { x: 240, y: 160, w: 132, h: 70, title: 'gateway', sub: ':3000', kind: 'gateway' },
    'g-worker-a': { x: 450, y: 30, w: 270, h: 170, title: 'worker A', sub: ':3001' },
    'g-worker-b': { x: 450, y: 230, w: 270, h: 110, title: 'worker B', sub: ':3002' },
    's-worker-a': { x: 450, y: 8, w: 270, h: 160, title: 'worker A', sub: ':3001' },
    's-worker-b': { x: 450, y: 186, w: 270, h: 92, title: 'worker B', sub: ':3002' },
    's-worker-c': { x: 450, y: 292, w: 270, h: 92, title: 'worker C', sub: ':3003' }
};

const CHIPS = {
    'catalog': 'catalog',
    'orders': 'orders',
    'account': 'account',
    'orders-2': 'orders'
};

const MODES = {
    standalone: {
        summary: 'One process runs every segment. Ideal for development, testing and small deployments.',
        nodes: ['browser', 'standalone'],
        links: [['browser', 'standalone']],
        chips: {
            'catalog': [395, 110],
            'orders': [395, 175],
            'account': [395, 240],
            'orders-2': [395, 175]
        },
        hiddenChips: ['orders-2'],
        route: (segment) => ({ links: ['browser>standalone'], chip: segment }),
        files: [
            {
                name: 'standalone.json',
                content: {
                    http: { host: 'localhost', port: 3000 },
                    standalone: { segments: ['catalog', 'orders', 'account'] }
                }
            }
        ]
    },

    gateway: {
        summary: 'The gateway routes each call to the worker that runs the function. Workers register themselves at the gateway.',
        nodes: ['browser', 'gateway', 'g-worker-a', 'g-worker-b'],
        links: [['browser', 'gateway'], ['gateway', 'g-worker-a'], ['gateway', 'g-worker-b']],
        chips: {
            'catalog': [480, 75],
            'account': [480, 133],
            'orders': [480, 275],
            'orders-2': [480, 275]
        },
        hiddenChips: ['orders-2'],
        route: (segment) => ({
            links: ['browser>gateway', segment === 'orders' ? 'gateway>g-worker-b' : 'gateway>g-worker-a'],
            chip: segment
        }),
        files: [
            { name: 'gateway.json', content: { http: { host: 'gateway', port: 3000 }, gateway: {} } },
            { name: 'worker-a.json', content: workerConfig('worker-a', 3001, ['catalog', 'account']) },
            { name: 'worker-b.json', content: workerConfig('worker-b', 3002, ['orders']) }
        ]
    },

    scaled: {
        summary: 'Two workers run the orders segment. The gateway balances calls over them round robin and skips workers that report unhealthy.',
        nodes: ['browser', 'gateway', 's-worker-a', 's-worker-b', 's-worker-c'],
        links: [['browser', 'gateway'], ['gateway', 's-worker-a'], ['gateway', 's-worker-b'], ['gateway', 's-worker-c']],
        chips: {
            'catalog': [480, 48],
            'account': [480, 106],
            'orders': [480, 224],
            'orders-2': [480, 330]
        },
        hiddenChips: [],
        route: (segment, roundRobin) =>
        {
            if (segment !== 'orders')
            {
                return { links: ['browser>gateway', 'gateway>s-worker-a'], chip: segment };
            }

            return roundRobin.next() === 0
                ? { links: ['browser>gateway', 'gateway>s-worker-b'], chip: 'orders', balanced: true }
                : { links: ['browser>gateway', 'gateway>s-worker-c'], chip: 'orders-2', balanced: true };
        },
        files: [
            { name: 'gateway.json', content: { http: { host: 'gateway', port: 3000 }, gateway: {} } },
            { name: 'worker-a.json', content: workerConfig('worker-a', 3001, ['catalog', 'account']) },
            { name: 'worker-b.json', content: workerConfig('worker-b', 3002, ['orders']) },
            { name: 'worker-c.json', content: workerConfig('worker-c', 3003, ['orders']) }
        ]
    }
};

const REQUEST_SEQUENCE = ['catalog', 'orders', 'account', 'orders', 'catalog', 'orders'];
const AUTOPLAY_INTERVAL = 9000;
const LOG_SIZE = 4;
const MAX_JSON_LINE = 42;

function workerConfig(host, port, segments)
{
    return {
        http: { host, port },
        worker: { gateway: 'http://gateway:3000', segments }
    };
}

function formatJson(value, indent = '', prefixLength = 0)
{
    const inner = indent + '    ';

    if (Array.isArray(value))
    {
        return `[${value.map((item) => JSON.stringify(item)).join(', ')}]`;
    }

    if (value === null || typeof value !== 'object')
    {
        return JSON.stringify(value);
    }

    const entries = Object.entries(value);

    if (entries.length === 0)
    {
        return '{}';
    }

    const inline = `{ ${entries.map(([key, item]) => `"${key}": ${formatJson(item)}`).join(', ')} }`;
    const simple = entries.every(([, item]) => typeof item !== 'object' || item === null);

    if (simple && prefixLength + inline.length <= MAX_JSON_LINE)
    {
        return inline;
    }

    const lines = entries.map(([key, item]) =>
    {
        const prefix = `${inner}"${key}": `;

        return prefix + formatJson(item, inner, prefix.length + 1);
    });

    return `{\n${lines.join(',\n')}\n${indent}}`;
}

function highlightJson(text)
{
    const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    return escaped.replace(/("(?:[^"\\]|\\.)*")(\s*:)?|\b(\d+)\b/g, (match, string, colon, number) =>
    {
        if (number !== undefined)
        {
            return `<span class="n">${number}</span>`;
        }

        return colon !== undefined
            ? `<span class="p">${string}</span>${colon}`
            : `<span class="s">${string}</span>`;
    });
}

function linkPath(from, to)
{
    const x1 = from.x + from.w;
    const y1 = from.y + from.h / 2;
    const x2 = to.x;
    const y2 = to.y + to.h / 2;
    const middle = (x1 + x2) / 2;

    return `M${x1} ${y1} C ${middle} ${y1}, ${middle} ${y2}, ${x2} ${y2}`;
}

class TopologyExplorer
{
    #root;
    #stage;
    #summary;
    #log;
    #tabs;
    #code;
    #badge;
    #buttons;

    #nodes = new Map();
    #links = new Map();
    #chips = new Map();
    #packet;

    #mode = 'standalone';
    #version = 0;
    #files = [];
    #counter = 0;
    #userInteracted = false;

    constructor(root)
    {
        this.#root = root;
        this.#stage = root.querySelector('#topology');
        this.#summary = root.querySelector('#topology-summary');
        this.#log = root.querySelector('#request-log');
        this.#tabs = root.querySelector('#file-tabs');
        this.#code = root.querySelector('#config-code code');
        this.#badge = root.querySelector('.unchanged');
        this.#buttons = [...root.querySelectorAll('.seg-button')];

        this.#draw();
        this.#bindControls();
        this.setMode('standalone', false);
    }

    get #roundRobin()
    {
        return { next: () => this.#counter++ % 2 };
    }

    setMode(mode, announce = true)
    {
        const previousFiles = this.#files.map((file) => file.name);
        const config = MODES[mode];

        this.#mode = mode;
        this.#version++;
        this.#files = config.files;

        this.#buttons.forEach((button) =>
        {
            const selected = button.dataset.mode === mode;

            button.setAttribute('aria-selected', String(selected));
            button.tabIndex = selected ? 0 : -1;
        });

        for (const [id, node] of this.#nodes)
        {
            node.classList.toggle('hidden', config.nodes.includes(id) === false);
        }

        const activeLinks = config.links.map(([from, to]) => `${from}>${to}`);

        for (const [id, link] of this.#links)
        {
            link.classList.toggle('hidden', activeLinks.includes(id) === false);
        }

        for (const [id, chip] of this.#chips)
        {
            const [x, y] = config.chips[id];

            chip.style.transform = `translate(${x}px, ${y}px)`;
            chip.classList.toggle('hidden', config.hiddenChips.includes(id));
        }

        this.#summary.textContent = config.summary;

        const newFiles = config.files.filter((file) => previousFiles.includes(file.name) === false);
        const selected = newFiles.at(-1) ?? config.files[0];

        this.#renderTabs(newFiles.map((file) => file.name), selected.name);

        if (announce)
        {
            this.#badge.classList.remove('pulse');
            void this.#badge.offsetWidth;
            this.#badge.classList.add('pulse');
        }
    }

    async run()
    {
        const clock = new Clock(this.#root);

        if (reducedMotion.matches)
        {
            return;
        }

        this.#autoplay(clock);

        let index = 0;

        while (true)
        {
            const segment = REQUEST_SEQUENCE[index++ % REQUEST_SEQUENCE.length];

            await this.#request(clock, segment);
            await clock.wait(450);
        }
    }

    async #autoplay(clock)
    {
        const order = Object.keys(MODES);

        while (this.#userInteracted === false)
        {
            await clock.wait(AUTOPLAY_INTERVAL);

            if (this.#userInteracted)
            {
                return;
            }

            const next = order[(order.indexOf(this.#mode) + 1) % order.length];

            this.setMode(next);
        }
    }

    async #request(clock, segment)
    {
        const version = this.#version;
        const proceed = () => version === this.#version;
        const config = MODES[this.#mode];
        const route = config.route(segment, this.#roundRobin);
        const links = route.links.map((id) => this.#links.get(id));
        const chip = this.#chips.get(route.chip);
        const target = route.links.at(-1).split('>')[1];
        const packet = this.#packet;

        packet.classList.add('topo-packet');
        packet.style.color = `var(--seg-${Object.keys(SEGMENTS).indexOf(segment) + 1})`;
        packet.setAttribute('fill', 'currentColor');

        this.#appendLog(segment, NODES[target], route.balanced === true);

        for (const link of links)
        {
            if (await travel(clock, packet, link, 600, { proceed }) === false)
            {
                packet.classList.remove('is-visible');
                return;
            }
        }

        chip.classList.add('hit');
        await clock.wait(350);
        chip.classList.remove('hit');

        for (const link of [...links].reverse())
        {
            if (await travel(clock, packet, link, 600, { proceed, reverse: true }) === false)
            {
                break;
            }
        }

        packet.classList.remove('is-visible');
    }

    #appendLog(segment, target, balanced)
    {
        const { name, fn } = SEGMENTS[segment];
        const item = document.createElement('li');

        item.innerHTML = `POST /rpc/<span class="fn">${name}/${fn}</span> → <span class="to">${target.title} ${target.sub}</span>`
            + (balanced ? ' <span class="rr">round robin</span>' : '');

        this.#log.appendChild(item);

        while (this.#log.children.length > LOG_SIZE)
        {
            this.#log.firstElementChild.remove();
        }
    }

    #renderTabs(newNames, selectedName)
    {
        this.#tabs.replaceChildren();

        for (const file of this.#files)
        {
            const tab = document.createElement('button');
            const selected = file.name === selectedName;

            tab.type = 'button';
            tab.className = 'file-tab';
            tab.setAttribute('role', 'tab');
            tab.setAttribute('aria-selected', String(selected));
            tab.classList.toggle('new', newNames.includes(file.name));
            tab.textContent = file.name;
            tab.addEventListener('click', () =>
            {
                this.#userInteracted = true;
                this.#renderTabs(newNames, file.name);
            });

            this.#tabs.appendChild(tab);

            if (selected)
            {
                this.#tabs.scrollLeft = Math.max(0, tab.offsetLeft + tab.offsetWidth - this.#tabs.clientWidth);
            }
        }

        const file = this.#files.find((candidate) => candidate.name === selectedName);

        this.#code.innerHTML = highlightJson(formatJson(file.content));
        this.#code.style.animation = 'none';
        void this.#code.offsetWidth;
        this.#code.style.animation = '';
    }

    #bindControls()
    {
        this.#buttons.forEach((button, index) =>
        {
            button.addEventListener('click', () =>
            {
                this.#userInteracted = true;

                if (button.dataset.mode !== this.#mode)
                {
                    this.setMode(button.dataset.mode);
                }
            });

            button.addEventListener('keydown', (event) =>
            {
                const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];

                if (step === undefined)
                {
                    return;
                }

                const next = this.#buttons[(index + step + this.#buttons.length) % this.#buttons.length];

                next.focus();
                next.click();
                event.preventDefault();
            });
        });
    }

    #draw()
    {
        const linkLayer = svg('g', {}, this.#stage);
        const nodeLayer = svg('g', {}, this.#stage);
        const chipLayer = svg('g', {}, this.#stage);

        for (const [id, node] of Object.entries(NODES))
        {
            const group = svg('g', { class: `topo-node ${node.kind ?? 'process'}` }, nodeLayer);
            const center = node.kind !== undefined;

            svg('rect', { x: node.x, y: node.y, width: node.w, height: node.h, rx: 12 }, group);

            if (center)
            {
                const title = svg('text', { x: node.x + node.w / 2, y: node.y + 31, class: 'topo-title', 'text-anchor': 'middle' }, group);
                const sub = svg('text', { x: node.x + node.w / 2, y: node.y + 50, class: 'topo-sub', 'text-anchor': 'middle' }, group);

                title.textContent = node.title;
                sub.textContent = node.sub;
            }
            else
            {
                const title = svg('text', { x: node.x + 16, y: node.y + 26, class: 'topo-title' }, group);
                const sub = svg('text', { x: node.x + node.w - 16, y: node.y + 26, class: 'topo-sub', 'text-anchor': 'end' }, group);

                title.textContent = node.title;
                sub.textContent = node.sub;
            }

            this.#nodes.set(id, group);
        }

        const allLinks = new Set(Object.values(MODES).flatMap((mode) => mode.links.map((link) => link.join('>'))));

        for (const id of allLinks)
        {
            const [from, to] = id.split('>');
            const path = svg('path', { class: 'topo-link', d: linkPath(NODES[from], NODES[to]) }, linkLayer);

            this.#links.set(id, path);
        }

        for (const [id, segment] of Object.entries(CHIPS))
        {
            const { name, fn } = SEGMENTS[segment];
            const group = svg('g', { class: `chip chip-${segment}` }, chipLayer);

            svg('rect', { width: CHIP_WIDTH, height: CHIP_HEIGHT, rx: 8 }, group);

            const label = svg('text', { x: 14, y: 19, class: 'chip-name' }, group);
            const detail = svg('text', { x: 14, y: 35, class: 'chip-fn' }, group);

            label.textContent = `segment · ${name}`;
            detail.textContent = `${fn}()`;

            this.#chips.set(id, group);
        }

        this.#packet = svg('circle', { r: 6, class: 'packet' }, this.#stage);
    }
}

/* ==========================================================================
   Page behaviour
   ========================================================================== */

function setUpHeader()
{
    const header = document.querySelector('.site-header');
    const update = () => header.classList.toggle('scrolled', window.scrollY > 8);

    update();
    window.addEventListener('scroll', update, { passive: true });
}

function setUpCopyButtons()
{
    for (const button of document.querySelectorAll('[data-copy]'))
    {
        const use = button.querySelector('use');

        button.addEventListener('click', async () =>
        {
            try
            {
                await navigator.clipboard.writeText(button.dataset.copy);
            }
            catch
            {
                return;
            }

            button.classList.add('copied');
            use.setAttribute('href', '#i-check');

            setTimeout(() =>
            {
                button.classList.remove('copied');
                use.setAttribute('href', '#i-copy');
            }, 1600);
        });
    }
}

function setUpReveal()
{
    if (reducedMotion.matches)
    {
        return;
    }

    const selector = '.section-head, .compare-col, .step, .build-explainer, .explorer, .feature, .security-note, .start-copy, .terminal, .link-card';
    const elements = document.querySelectorAll(selector);

    const observer = new IntersectionObserver((entries) =>
    {
        for (const entry of entries)
        {
            if (entry.isIntersecting)
            {
                entry.target.classList.add('revealed');
                observer.unobserve(entry.target);
            }
        }
    }, { rootMargin: '0px 0px -8% 0px' });

    for (const element of elements)
    {
        const siblings = [...element.parentElement.children].filter((child) => child.matches(selector));
        const position = siblings.indexOf(element);

        element.classList.add('reveal');
        element.style.transitionDelay = `${Math.min(position, 5) * 60}ms`;

        observer.observe(element);
    }
}

function setUpAnimations()
{
    const call = document.querySelector('#call-animation');
    const build = document.querySelector('#build-animation');
    const explorer = new TopologyExplorer(document.querySelector('#explorer'));

    if (reducedMotion.matches)
    {
        call.classList.add('is-static');
        setBuildPhase(build, 'build');
        return;
    }

    animateCall(call);
    animateBuild(build);
    explorer.run();
}

setUpHeader();
setUpCopyButtons();
setUpReveal();
setUpAnimations();
