---
description: Where to keep state in a distributed Jitar application, and how to keep data consistent across segments with compensating actions (sagas).
---

# State and consistency

A Jitar application can run as one process today and as many tomorrow. Code that keeps working in both cases is careful about where state lives and how multi-step changes are kept consistent.

## Where state lives

| State | Where | Why |
|:--|:--|:--|
| Session, UI and user state | The client (browser) | Cheapest and simplest. The client is the one place every call starts from |
| Business data | A database or other external store | Shared by every process and survives restarts |
| Connections, pools and caches per process | A [resource](../concepts/resources) module | One instance for all segments in the process |
| Module-level variables in segmented modules | Nowhere | Each segment, and each process, has its own copy |

Keep functions stateless: everything a function needs comes in through its arguments, a store, or a resource. Then it doesn't matter where, or in how many places, it runs.

::: tip CACHES
An in-memory cache in a resource is per process. With several workers, each has its own cache, and they can disagree. Use a shared cache (like Redis) when that matters.
:::

## Data consistency

When all steps of a change run in one process, a database transaction keeps them consistent. When the steps run in different segments, there is no shared transaction. The **saga pattern** solves this: run the steps one by one, and when one fails, undo the ones that succeeded with compensating actions.

```ts
export async function placeOrder(productIds: string[], address: string): Promise<Delivery>
{
    let stockReserved = false;
    let order: Order | undefined;

    try
    {
        const products = await getProducts(productIds);

        await reserveStock(productIds);
        stockReserved = true;

        order = await createOrder(products);

        return await planDelivery(address, order);
    }
    catch (error)
    {
        const compensations: Promise<void>[] = [];

        if (stockReserved) compensations.push(releaseStock(productIds));
        if (order !== undefined) compensations.push(cancelOrder(order));

        await Promise.allSettled(compensations);

        throw error;
    }
}
```

Guidelines:

* **Track what succeeded.** Any step can fail, including a step that already did its work but whose response got lost.
* **Make compensations idempotent.** Undoing twice, or undoing something that never happened, must be harmless.
* **Run independent compensations in parallel** with `Promise.allSettled`, and rethrow the original error.
* **Log failed compensations.** They need attention, or a retry mechanism.

Using sagas everywhere, also where all steps currently run in one segment, means the code keeps working when you split segments later. Use transactions only for steps that will always live together.

## Idempotency

A call can fail after the function has done its work, for example when a worker stops before the response is sent. Jitar doesn't retry calls, but your clients might. Functions that change data are safer when calling them twice has the same effect as once, for example by accepting a client-generated id.
