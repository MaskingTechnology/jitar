
const form = document.querySelector('form');
const output = document.querySelector('output');

// The page and the procedures share the same address. The service
// behind it decides where each request goes, so there's no need for CORS.

async function call(procedure, options)
{
    const response = await fetch(`/rpc/${procedure}`, options);

    if (response.ok === false)
    {
        throw new Error(await response.text());
    }

    return response.json();
}

function calculateTotal(productId, quantity)
{
    return call('orders/calculateTotal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, quantity })
    });
}

async function showProducts()
{
    const products = await call('catalog/getProducts');
    const options = products.map(product => new Option(`${product.name} (€${product.price})`, product.id));

    form.elements.productId.replaceChildren(...options);
}

async function showTotal()
{
    const total = await calculateTotal(form.elements.productId.value, form.elements.quantity.valueAsNumber);

    output.textContent = `Total: €${total}`;
}

function showError(error)
{
    output.textContent = `Something went wrong: ${error.message}`;
}

form.addEventListener('submit', event =>
{
    event.preventDefault();

    showTotal().catch(showError);
});

showProducts().catch(showError);
