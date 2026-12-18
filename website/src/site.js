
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
   Hero: one blob that breaks apart into services and back together

   The blob is shaped by invisible dots. Every dot belongs to one of three
   groups. Merged, the groups form a single round cloud, each filling the
   slice that faces its angle. Every time the cloud splits it follows the
   next layout, so the same code is deployed in a different way each time.
   Positions are in units of the canvas' shortest side, relative to its
   centre.

   Each dot spreads a soft field around itself, and the blob is everywhere
   that field is strong enough. Close dots melt into one shape; as groups
   pull apart, the shape stretches into a bridge and snaps.
   ========================================================================== */

const CLOUD_DOTS = 150;
const CLOUD_RADIUS = 0.34;
const CLOUD_GROUPS = [
    { angle: -150, color: '--seg-1' },
    { angle: -30, color: '--seg-2' },
    { angle: 90, color: '--seg-3' }
];

// Where each group goes when the cloud splits, in the order of the groups
// above. A group either gathers into its own piece at x, y (scale keeps it
// within the canvas), or keeps its place in the cloud and shifts by x, y, so
// groups that keep together stay one piece. Every layout is the same code,
// split up differently: what changes is which parts are deployed together.
const CLOUD_LAYOUTS = [
    // Every part on its own.
    [{ x: -0.25, y: -0.13, scale: 1 }, { x: 0.25, y: -0.13, scale: 1 }, { x: 0, y: 0.24, scale: 1 }],

    // The orange part on its own, the others together.
    [{ x: -0.12, y: 0.04, keep: true }, { x: 0.36, y: -0.2, scale: 0.85 }, { x: -0.12, y: 0.04, keep: true }],

    // The pink part on its own, the others together.
    [{ x: 0, y: -0.07, keep: true }, { x: 0, y: -0.07, keep: true }, { x: 0, y: 0.25, scale: 0.85 }],

    // The blue part on its own, the others together.
    [{ x: -0.36, y: -0.2, scale: 0.85 }, { x: 0.12, y: 0.04, keep: true }, { x: 0.12, y: 0.04, keep: true }]
];

// Hold merged, then split and hold split, then merge (milliseconds).
const CLOUD_HOLD_MERGED = 2400;
const CLOUD_TRAVEL = 2200;
const CLOUD_HOLD_SPLIT = 3200;
const CLOUD_CYCLE = CLOUD_HOLD_MERGED + CLOUD_TRAVEL + CLOUD_HOLD_SPLIT + CLOUD_TRAVEL;
const CLOUD_STAGGER = 0.3;
const CLOUD_STILL_SPLIT = 0.6;
const CLOUD_EDGE_FADE = 0.06;
const CLOUD_THREAD_MIN = 0.12;
const CLOUD_THREAD_SPEED = 0.16;

// The field is sampled on a grid of this many CSS pixels; each dot reaches
// this far (in units), and the blob's edge lies where the field reaches the threshold.
const BLOB_CELL = 4;
const BLOB_REACH = 0.1;
const BLOB_THRESHOLD = 1.8;

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

class HeroCloud
{
    #canvas;
    #context;
    #groups;
    #dots;
    #threads = [];
    #colors = {};
    #size = { width: 0, height: 0, unit: 0, ratio: 1 };

    // The field, one value per grid point, with the colour it carries.
    #field;

    // Shade and glow are painted at grid size, then scaled up smoothly; the
    // layer composes the blob at full size before it goes onto the canvas.
    #paint = document.createElement('canvas');
    #paintContext = this.#paint.getContext('2d');
    #shadeImage;
    #glowImage;
    #layer = document.createElement('canvas');
    #layerContext = this.#layer.getContext('2d');

    constructor(canvas)
    {
        this.#canvas = canvas;
        this.#context = canvas.getContext('2d');
        this.#groups = CLOUD_GROUPS.map((group) => this.#createGroup(group));
        this.#dots = this.#createDots();

        new ResizeObserver(() => this.#resize()).observe(canvas);
        window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => this.#readColors());

        this.#readColors();
        this.#resize();
    }

    async run()
    {
        const clock = new Clock(this.#canvas);

        let layout = 0;
        let elapsed = 0;
        let inCycle = 0;
        let last = performance.now();

        while (true)
        {
            await clock.frame();

            const now = performance.now();
            const delta = now - last;
            const step = delta > RESUME_THRESHOLD ? RESUME_DELTA : delta;

            elapsed += step;
            inCycle += step;
            last = now;

            // The next layout is placed while merged, so the switch is invisible.

            if (inCycle >= CLOUD_CYCLE)
            {
                inCycle -= CLOUD_CYCLE;
                layout = (layout + 1) % CLOUD_LAYOUTS.length;

                this.#placeLayout(CLOUD_LAYOUTS[layout]);
            }

            this.#draw(elapsed / 1000, this.#splitAt(inCycle));
        }
    }

    still()
    {
        this.#draw(0, CLOUD_STILL_SPLIT);
    }

    #createGroup({ angle, color })
    {
        return {
            radians: angle * Math.PI / 180,
            color,
            members: []
        };
    }

    #createDots()
    {
        const dots = [];

        // A sunflower pattern spreads the dots evenly over the merged cloud.

        for (let index = 0; index < CLOUD_DOTS; index++)
        {
            const reach = Math.sqrt((index + 0.5) / CLOUD_DOTS);
            const angle = index * GOLDEN_ANGLE;
            const jitter = 0.035;

            const dot = {
                reach,
                mergedX: Math.cos(angle) * reach * CLOUD_RADIUS + (Math.random() - 0.5) * jitter,
                mergedY: Math.sin(angle) * reach * CLOUD_RADIUS + (Math.random() - 0.5) * jitter,
                phase: Math.random() * Math.PI * 2,
                speed: 0.4 + Math.random() * 0.5,
                x: 0,
                y: 0,
                split: 0
            };

            dot.group = this.#nearestGroup(Math.atan2(dot.mergedY, dot.mergedX));
            dot.group.members.push(dot);

            dots.push(dot);
        }

        for (const group of this.#groups)
        {
            const members = group.members;

            group.centreX = members.reduce((sum, dot) => sum + dot.mergedX, 0) / members.length;
            group.centreY = members.reduce((sum, dot) => sum + dot.mergedY, 0) / members.length;
            group.farthest = Math.max(...members.map((dot) => Math.hypot(dot.mergedX - group.centreX, dot.mergedY - group.centreY)));
        }

        this.#dots = dots;
        this.#placeLayout(CLOUD_LAYOUTS[0]);

        return dots;
    }

    #placeLayout(layout)
    {
        this.#groups.forEach((group, index) =>
        {
            const place = layout[index];

            this.#placeSplit(group, place);

            group.splitCentreX = place.keep ? group.centreX + place.x : place.x;
            group.splitCentreY = place.keep ? group.centreY + place.y : place.y;
        });

        // Thread lengths come from where the groups end up, so pulses keep a
        // steady pace while the groups are still moving.

        this.#threads = this.#groups.map((from, index) =>
        {
            const to = this.#groups[(index + 1) % this.#groups.length];
            const together = layout[index].keep && layout[(index + 1) % this.#groups.length].keep;
            const length = Math.hypot(to.splitCentreX - from.splitCentreX, to.splitCentreY - from.splitCentreY);

            return { from, to, length: together ? 0 : length };
        });
    }

    #nearestGroup(angle)
    {
        const difference = (group) => Math.abs(Math.atan2(Math.sin(angle - group.radians), Math.cos(angle - group.radians)));

        return this.#groups.reduce((nearest, group) => difference(group) < difference(nearest) ? group : nearest);
    }

    // Split, a group keeps the arrangement of its slice, pulled into a rounder,
    // tighter cluster around its own centre.

    #placeSplit(group, place)
    {
        const { members, centreX, centreY, farthest } = group;

        if (place.keep)
        {
            for (const dot of members)
            {
                dot.splitX = dot.mergedX + place.x;
                dot.splitY = dot.mergedY + place.y;
            }

            return;
        }

        const radius = CLOUD_RADIUS * Math.sqrt(members.length / CLOUD_DOTS) * 0.95 * place.scale;
        const scale = radius / farthest;

        for (const dot of members)
        {
            const offsetX = dot.mergedX - centreX;
            const offsetY = dot.mergedY - centreY;
            const distance = Math.hypot(offsetX, offsetY) / farthest;
            const round = distance === 0 ? 1 : Math.pow(distance, -0.25);

            dot.splitX = place.x + offsetX * scale * (0.5 + 0.5 * round);
            dot.splitY = place.y + offsetY * scale * (0.5 + 0.5 * round);
        }
    }

    #splitAt(time)
    {
        if (time < CLOUD_HOLD_MERGED)
        {
            return 0;
        }

        time -= CLOUD_HOLD_MERGED;

        if (time < CLOUD_TRAVEL)
        {
            return time / CLOUD_TRAVEL;
        }

        time -= CLOUD_TRAVEL;

        if (time < CLOUD_HOLD_SPLIT)
        {
            return 1;
        }

        return Math.max(1 - (time - CLOUD_HOLD_SPLIT) / CLOUD_TRAVEL, 0);
    }

    #readColors()
    {
        const style = getComputedStyle(this.#canvas);
        const context = this.#context;

        // The canvas normalises any CSS colour to #rrggbb, which is easy to mix.

        const resolve = (name) =>
        {
            context.fillStyle = style.getPropertyValue(name).trim();

            const hex = context.fillStyle;

            return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
        };

        this.#colors = {
            base: resolve('--brand'),
            light: window.matchMedia('(prefers-color-scheme: light)').matches
        };

        for (const group of this.#groups)
        {
            group.rgb = resolve(group.color);
        }
    }

    #resize()
    {
        const ratio = window.devicePixelRatio || 1;
        const { width, height } = this.#canvas.getBoundingClientRect();

        this.#canvas.width = Math.round(width * ratio);
        this.#canvas.height = Math.round(height * ratio);
        this.#layer.width = this.#canvas.width;
        this.#layer.height = this.#canvas.height;
        this.#size = { width, height, unit: Math.min(width, height), ratio };

        const columns = Math.ceil(width / BLOB_CELL) + 1;
        const rows = Math.ceil(height / BLOB_CELL) + 1;
        const points = columns * rows;

        this.#field = {
            columns,
            rows,
            weight: new Float32Array(points),
            red: new Float32Array(points),
            green: new Float32Array(points),
            blue: new Float32Array(points)
        };

        this.#paint.width = columns;
        this.#paint.height = rows;
        this.#shadeImage = this.#paintContext.createImageData(columns, rows);
        this.#glowImage = this.#paintContext.createImageData(columns, rows);

        if (reducedMotion.matches)
        {
            this.still();
        }
    }

    #draw(seconds, split)
    {
        const { width, height, unit, ratio } = this.#size;
        const context = this.#context;

        if (unit === 0)
        {
            return;
        }

        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        context.clearRect(0, 0, width, height);
        context.translate(width / 2, height / 2);
        context.scale(unit, unit);

        this.#moveDots(seconds, split);
        this.#drawThreads(seconds, split);
        this.#computeField();
        this.#drawBlob();
    }

    // Outer dots leave first and return last, so the cloud seems to peel apart.
    // Each dot takes on its group's colour as it leaves.

    #moveDots(seconds, split)
    {
        const base = this.#colors.base;

        for (const dot of this.#dots)
        {
            const delay = (1 - dot.reach) * CLOUD_STAGGER;
            const progress = easeInOut(Math.min(Math.max((split - delay) / (1 - CLOUD_STAGGER), 0), 1));
            const swirl = Math.sin(progress * Math.PI) * 0.04;
            const drift = 0.008 + 0.004 * dot.reach;

            const deltaX = dot.splitX - dot.mergedX;
            const deltaY = dot.splitY - dot.mergedY;

            dot.split = progress;
            dot.x = dot.mergedX + deltaX * progress - deltaY * swirl + Math.sin(seconds * dot.speed + dot.phase) * drift;
            dot.y = dot.mergedY + deltaY * progress + deltaX * swirl + Math.cos(seconds * dot.speed * 0.8 + dot.phase) * drift;

            const mix = 0.1 + 0.9 * progress;

            dot.rgb = base.map((value, index) => value + (dot.group.rgb[index] - value) * mix);
        }
    }

    // Every dot adds a smooth bump that is strongest at its centre and gone at
    // its reach. Colours are added with the same weight, so they blend where
    // dots of different groups meet.

    #computeField()
    {
        const { width, height, unit } = this.#size;
        const { columns, rows, weight, red, green, blue } = this.#field;
        const reach = BLOB_REACH * unit;
        const reachSquared = reach * reach;

        weight.fill(0);
        red.fill(0);
        green.fill(0);
        blue.fill(0);

        for (const dot of this.#dots)
        {
            const x = width / 2 + dot.x * unit;
            const y = height / 2 + dot.y * unit;
            const [r, g, b] = dot.rgb;

            const firstColumn = Math.max(Math.ceil((x - reach) / BLOB_CELL), 0);
            const lastColumn = Math.min(Math.floor((x + reach) / BLOB_CELL), columns - 1);
            const firstRow = Math.max(Math.ceil((y - reach) / BLOB_CELL), 0);
            const lastRow = Math.min(Math.floor((y + reach) / BLOB_CELL), rows - 1);

            for (let row = firstRow; row <= lastRow; row++)
            {
                const offsetY = row * BLOB_CELL - y;

                for (let column = firstColumn; column <= lastColumn; column++)
                {
                    const offsetX = column * BLOB_CELL - x;
                    const distance = (offsetX * offsetX + offsetY * offsetY) / reachSquared;

                    if (distance >= 1)
                    {
                        continue;
                    }

                    const strength = (1 - distance) * (1 - distance);
                    const index = row * columns + column;

                    weight[index] += strength;
                    red[index] += strength * r;
                    green[index] += strength * g;
                    blue[index] += strength * b;
                }
            }
        }
    }

    // Faint threads with travelling pulses keep the groups connected when apart.

    #drawThreads(seconds, split)
    {
        const context = this.#context;
        const strength = Math.max(split - 0.4, 0) / 0.6;

        if (strength === 0)
        {
            return;
        }

        const centres = this.#groups.map((group) => ({
            x: group.members.reduce((sum, dot) => sum + dot.x, 0) / group.members.length,
            y: group.members.reduce((sum, dot) => sum + dot.y, 0) / group.members.length,
            group
        }));

        context.lineWidth = 1 / this.#size.unit;

        for (let index = 0; index < this.#threads.length; index++)
        {
            const thread = this.#threads[index];

            // Groups that stay together need no thread; long threads thin out.

            if (thread.length < CLOUD_THREAD_MIN)
            {
                continue;
            }

            const from = centres[index];
            const to = centres[(index + 1) % centres.length];
            const visible = strength * Math.min(0.45 / thread.length, 1);
            const gradient = context.createLinearGradient(from.x, from.y, to.x, to.y);
            const [r1, g1, b1] = from.group.rgb;
            const [r2, g2, b2] = to.group.rgb;

            gradient.addColorStop(0, `rgb(${r1} ${g1} ${b1} / ${0.35 * visible})`);
            gradient.addColorStop(1, `rgb(${r2} ${g2} ${b2} / ${0.35 * visible})`);

            context.strokeStyle = gradient;
            context.setLineDash([2 / this.#size.unit, 6 / this.#size.unit]);
            context.beginPath();
            context.moveTo(from.x, from.y);
            context.lineTo(to.x, to.y);
            context.stroke();

            const travel = (seconds * CLOUD_THREAD_SPEED / thread.length + index / centres.length) % 1;
            const pulseX = from.x + (to.x - from.x) * travel;
            const pulseY = from.y + (to.y - from.y) * travel;
            const fade = Math.sin(travel * Math.PI);
            const [r, g, b] = travel < 0.5 ? from.group.rgb : to.group.rgb;

            context.fillStyle = `rgb(${r} ${g} ${b} / ${0.9 * strength * fade})`;
            context.beginPath();
            context.arc(pulseX, pulseY, 2.4 / this.#size.unit, 0, Math.PI * 2);
            context.fill();
        }

        context.setLineDash([]);
    }

    #drawBlob()
    {
        const { width, height, unit, ratio } = this.#size;
        const { columns, rows } = this.#field;
        const light = this.#colors.light;
        const layer = this.#layerContext;
        const outline = this.#traceOutline();

        this.#paintShade(light ? 0.2 : 0.35);

        // Everything is composed on the layer first, so the glow and the edge
        // fade only touch the blob, not what is already on the canvas.

        const scaleUp = () => layer.drawImage(this.#paint, -BLOB_CELL / 2, -BLOB_CELL / 2, columns * BLOB_CELL, rows * BLOB_CELL);

        layer.setTransform(1, 0, 0, 1, 0, 0);
        layer.clearRect(0, 0, this.#layer.width, this.#layer.height);
        layer.setTransform(ratio, 0, 0, ratio, 0, 0);
        layer.imageSmoothingEnabled = true;
        layer.imageSmoothingQuality = 'high';

        // The shade, cut to the outline, with a soft rim on its edge.

        this.#paintContext.putImageData(this.#shadeImage, 0, 0);
        layer.globalCompositeOperation = 'source-over';
        scaleUp();

        layer.globalCompositeOperation = 'destination-in';
        layer.fill(outline.fill);

        layer.globalCompositeOperation = 'source-over';
        layer.strokeStyle = `rgb(255 255 255 / ${light ? 0.45 : 0.3})`;
        layer.lineWidth = 1.25;
        layer.lineCap = 'round';
        layer.stroke(outline.rim);

        // The glow goes underneath.

        this.#paintContext.putImageData(this.#glowImage, 0, 0);
        layer.globalCompositeOperation = 'destination-over';
        scaleUp();

        // Towards the canvas edges the blob fades instead of being cut off.

        const fade = Math.min(CLOUD_EDGE_FADE * unit, width / 2, height / 2);

        layer.globalCompositeOperation = 'destination-in';
        layer.fillStyle = this.#edgeFade(layer.createLinearGradient(0, 0, width, 0), fade / width);
        layer.fillRect(0, 0, width, height);
        layer.fillStyle = this.#edgeFade(layer.createLinearGradient(0, 0, 0, height), fade / height);
        layer.fillRect(0, 0, width, height);
        layer.globalCompositeOperation = 'source-over';

        this.#context.setTransform(1, 0, 0, 1, 0, 0);
        this.#context.drawImage(this.#layer, 0, 0);
    }

    #edgeFade(gradient, edge)
    {
        gradient.addColorStop(0, 'rgb(0 0 0 / 0)');
        gradient.addColorStop(edge, 'rgb(0 0 0 / 1)');
        gradient.addColorStop(1 - edge, 'rgb(0 0 0 / 1)');
        gradient.addColorStop(1, 'rgb(0 0 0 / 0)');

        return gradient;
    }

    // One pixel per grid point: the blended colour, a little brighter towards
    // the middle to give the blob some volume, and a glow that fades out
    // just beyond its edge.

    #paintShade(glowStrength)
    {
        const { weight, red, green, blue } = this.#field;
        const [baseRed, baseGreen, baseBlue] = this.#colors.base;
        const shade = this.#shadeImage.data;
        const glow = this.#glowImage.data;

        for (let index = 0; index < weight.length; index++)
        {
            const strength = weight[index];
            const pixel = index * 4;

            const r = strength > 0 ? red[index] / strength : baseRed;
            const g = strength > 0 ? green[index] / strength : baseGreen;
            const b = strength > 0 ? blue[index] / strength : baseBlue;

            const depth = Math.min(Math.max((strength - BLOB_THRESHOLD) / (BLOB_THRESHOLD * 0.6), 0), 1);
            const brightness = 0.84 + 0.16 * depth;
            const presence = Math.min(strength / BLOB_THRESHOLD, 1);

            shade[pixel] = r * brightness;
            shade[pixel + 1] = g * brightness;
            shade[pixel + 2] = b * brightness;
            shade[pixel + 3] = 255;

            glow[pixel] = r;
            glow[pixel + 1] = g;
            glow[pixel + 2] = b;
            glow[pixel + 3] = 255 * glowStrength * presence * presence;
        }
    }

    // Marching squares: every grid cell the edge passes through gets the part
    // of it that lies inside, with the edge found between its corners. Cells
    // that lie fully inside are gathered into runs. The rim holds only the
    // edge itself.

    #traceOutline()
    {
        const { columns, rows, weight } = this.#field;
        const fill = new Path2D();
        const rim = new Path2D();

        for (let row = 0; row < rows - 1; row++)
        {
            let runStart = -1;

            for (let column = 0; column < columns - 1; column++)
            {
                const topLeft = row * columns + column;
                const corners = [topLeft, topLeft + 1, topLeft + columns + 1, topLeft + columns];
                const inside = corners.filter((index) => weight[index] >= BLOB_THRESHOLD).length;

                if (inside === 4)
                {
                    runStart = runStart < 0 ? column : runStart;
                    continue;
                }

                if (runStart >= 0)
                {
                    fill.rect(runStart * BLOB_CELL, row * BLOB_CELL, (column - runStart) * BLOB_CELL, BLOB_CELL);
                    runStart = -1;
                }

                if (inside > 0)
                {
                    this.#traceCell(fill, rim, column, row, corners);
                }
            }

            if (runStart >= 0)
            {
                fill.rect(runStart * BLOB_CELL, row * BLOB_CELL, (columns - 1 - runStart) * BLOB_CELL, BLOB_CELL);
            }
        }

        return { fill, rim };
    }

    #traceCell(fill, rim, column, row, corners)
    {
        const weight = this.#field.weight;
        const positions = [[column, row], [column + 1, row], [column + 1, row + 1], [column, row + 1]];
        const points = [];

        // Walk around the cell: keep the corners inside, and add a point
        // wherever the edge crosses a side.

        for (let side = 0; side < 4; side++)
        {
            const next = (side + 1) % 4;
            const from = weight[corners[side]];
            const to = weight[corners[next]];
            const [fromX, fromY] = positions[side];
            const [toX, toY] = positions[next];

            if (from >= BLOB_THRESHOLD)
            {
                points.push({ x: fromX * BLOB_CELL, y: fromY * BLOB_CELL, edge: false });
            }

            if ((from >= BLOB_THRESHOLD) !== (to >= BLOB_THRESHOLD))
            {
                const at = (BLOB_THRESHOLD - from) / (to - from);

                points.push({
                    x: (fromX + (toX - fromX) * at) * BLOB_CELL,
                    y: (fromY + (toY - fromY) * at) * BLOB_CELL,
                    edge: true
                });
            }
        }

        fill.moveTo(points[0].x, points[0].y);

        for (let index = 1; index < points.length; index++)
        {
            fill.lineTo(points[index].x, points[index].y);
        }

        fill.closePath();

        for (let index = 0; index < points.length; index++)
        {
            const point = points[index];
            const next = points[(index + 1) % points.length];

            if (point.edge && next.edge)
            {
                rim.moveTo(point.x, point.y);
                rim.lineTo(next.x, next.y);
            }
        }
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
    const build = document.querySelector('#build-animation');
    const explorer = new TopologyExplorer(document.querySelector('#explorer'));
    const cloud = new HeroCloud(document.querySelector('#hero-cloud'));

    if (reducedMotion.matches)
    {
        setBuildPhase(build, 'build');
        return;
    }

    cloud.run();
    animateBuild(build);
    explorer.run();
}

setUpHeader();
setUpCopyButtons();
setUpReveal();
setUpAnimations();
