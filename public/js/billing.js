const token = localStorage.getItem('token');
if (!token) window.location.href = 'login.html';

let selectedCustomer = null;
let productsList = [];
let cart = [];
let appliedVoucher = null;

// Auth Headers Helper
const authHeaders = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
};

// Logout Handler
document.querySelectorAll('.logout-link').forEach(el => {
    el.addEventListener('click', (e) => {
        e.preventDefault();
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = 'login.html';
    });
});

// 1. Load Product Catalog into Dropdown
async function loadProducts() {
    const dropdown = document.getElementById('product-dropdown');
    const endpoints = ['/api/billing/products', '/api/products'];

    for (const url of endpoints) {
        try {
            const res = await fetch(url, { headers: authHeaders });
            if (!res.ok) continue;
            const data = await res.json();
            const list = Array.isArray(data) ? data : (data.products || data.data || []);

            if (list.length > 0) {
                productsList = list;
                dropdown.innerHTML = '<option value="">Select Prestige Model...</option>' +
                    productsList.map(p => {
                        const id = p.product_id || p.id;
                        const name = p.model_name || p.name;
                        const price = parseFloat(p.price || p.mrp || 0);
                        const warranty = p.default_warranty_months || p.warranty_months || 24;
                        return `<option value="${id}" data-name="${name}" data-price="${price}" data-warranty="${warranty}">
                            ${name} — ₹${price.toFixed(2)} (${warranty}m Warranty)
                        </option>`;
                    }).join('');
                return;
            }
        } catch (err) {
            console.error(`Failed on ${url}:`, err);
        }
    }
}

// 2. Customer Lookup by Phone
document.getElementById('btn-search-cust').addEventListener('click', async () => {
    const phone = document.getElementById('search-phone').value.trim();
    if (!phone) return alert('Please enter a customer phone number.');

    try {
        let cust = null;
        const res = await fetch(`/api/customers/phone/${encodeURIComponent(phone)}`, { headers: authHeaders });
        if (res.ok) {
            const data = await res.json();
            cust = data.customer || (data.customers && data.customers[0]) || (data.customer_id ? data : null);
        }

        if (!cust) {
            const allRes = await fetch('/api/customers', { headers: authHeaders });
            if (allRes.ok) {
                const allData = await allRes.json();
                const allList = Array.isArray(allData) ? allData : (allData.customers || allData.data || []);
                cust = allList.find(c => String(c.phone).trim() === phone);
            }
        }

        if (cust) {
            selectedCustomer = cust;
            document.getElementById('cust-name-display').innerText = cust.full_name || cust.name;
            document.getElementById('cust-tier-display').innerText = cust.membership_tier || cust.loyalty_tier || 'Bronze';
            document.getElementById('cust-points-display').innerText = cust.loyalty_points || 0;
            document.getElementById('customer-info').style.display = 'block';
        } else {
            alert('Customer not found. Register them in Customer Profiles first.');
            selectedCustomer = null;
            document.getElementById('customer-info').style.display = 'none';
        }
    } catch (err) {
        alert('Error looking up customer.');
    }
});

// 3. Add Serialized Appliance to Cart
document.getElementById('btn-add-item').addEventListener('click', () => {
    const dropdown = document.getElementById('product-dropdown');
    const selectedOpt = dropdown.options[dropdown.selectedIndex];
    const serial = document.getElementById('appliance-serial').value.trim().toUpperCase();

    if (!dropdown.value) return alert('Please select an appliance model.');
    if (!serial) return alert('Please enter or scan a unique serial number.');
    if (cart.some(item => item.serialNumber === serial)) {
        return alert('This serial number is already in the current invoice.');
    }

    cart.push({
        productId: dropdown.value,
        modelName: selectedOpt.dataset.name,
        price: parseFloat(selectedOpt.dataset.price),
        warrantyMonths: parseInt(selectedOpt.dataset.warranty || 24),
        serialNumber: serial
    });

    document.getElementById('appliance-serial').value = '';
    renderCart();
});

function removeCartItem(index) {
    cart.splice(index, 1);
    renderCart();
}

function renderCart() {
    const tbody = document.getElementById('cart-table-body');
    if (cart.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; color:#94a3b8;">No items added to invoice yet.</td></tr>';
    } else {
        tbody.innerHTML = cart.map((item, idx) => `
            <tr>
                <td><strong>${item.modelName}</strong></td>
                <td style="font-family:monospace; color:#e31837; font-weight:600;">${item.serialNumber}</td>
                <td>₹${item.price.toFixed(2)}</td>
                <td><button type="button" class="remove-btn" onclick="removeCartItem(${idx})"><i class="fa-solid fa-trash"></i></button></td>
            </tr>
        `).join('');
    }
    recalculateTotals();
}

// 4. Validate Exchange Mela Voucher Code
document.getElementById('btn-apply-voucher').addEventListener('click', async () => {
    const code = document.getElementById('voucher-code-input').value.trim().toUpperCase();
    const msgEl = document.getElementById('voucher-applied-msg');
    if (!code) return alert('Enter a voucher code (e.g. PEX-401414).');

    try {
        const res = await fetch('/api/exchange', { headers: authHeaders });
        const data = await res.json();

        if (!res.ok || !data.success || !Array.isArray(data.exchanges)) {
            throw new Error('Failed to fetch exchange vouchers');
        }

        const match = data.exchanges.find(e => String(e.voucher_code).trim().toUpperCase() === code);

        if (!match) {
            appliedVoucher = null;
            document.getElementById('exchange-input').value = 0;
            msgEl.innerText = `Voucher ${code} not found in active exchange records.`;
            msgEl.style.color = '#ef4444';
            msgEl.style.display = 'block';
            recalculateTotals();
            return;
        }

        if (String(match.status).toLowerCase() === 'redeemed') {
            appliedVoucher = null;
            document.getElementById('exchange-input').value = 0;
            msgEl.innerText = `Voucher ${code} has already been redeemed.`;
            msgEl.style.color = '#ef4444';
            msgEl.style.display = 'block';
            recalculateTotals();
            return;
        }

        const val = parseFloat(match.valuation_amount || 0);
        appliedVoucher = { code, amount: val };
        document.getElementById('exchange-input').value = val;
        msgEl.innerText = `✓ Voucher ${code} applied (-₹${val.toFixed(2)})`;
        msgEl.style.color = '#16a34a';
        msgEl.style.display = 'block';
        recalculateTotals();
    } catch (err) {
        console.error('Voucher validation error:', err);
        alert('Error connecting to exchange service.');
    }
});

// 5. Totals & Points Calculation (Matches backend: 1 pt per ₹100 spent)
document.getElementById('redeem-input').addEventListener('input', recalculateTotals);

function recalculateTotals() {
    const subtotal = cart.reduce((sum, item) => sum + item.price, 0);
    const maxPts = selectedCustomer ? parseInt(selectedCustomer.loyalty_points || 0) : 0;
    let redeemPts = Math.max(0, parseInt(document.getElementById('redeem-input').value || 0));

    if (redeemPts > maxPts) {
        redeemPts = maxPts;
        document.getElementById('redeem-input').value = maxPts;
    }

    const exchangeOff = parseFloat(document.getElementById('exchange-input').value || 0);
    const totalDiscount = redeemPts + exchangeOff;
    const finalTotal = Math.max(0, subtotal - totalDiscount);
    const earnedPoints = Math.floor(finalTotal / 100);

    document.getElementById('subtotal-val').innerText = `₹${subtotal.toFixed(2)}`;
    document.getElementById('final-val').innerText = `₹${finalTotal.toFixed(2)}`;
    document.getElementById('earned-points-val').innerText = `+${earnedPoints} pts`;

    return { subtotal, redeemPts, exchangeOff, totalDiscount, finalTotal, earnedPoints };
}

// 6. Checkout: Create Invoice, Register Warranties & Pop Official GST Receipt
document.getElementById('btn-checkout').addEventListener('click', async () => {
    if (!selectedCustomer) return alert('Please verify a customer first.');
    if (cart.length === 0) return alert('Please add at least one appliance to the invoice.');

    const totals = recalculateTotals();
    const btn = document.getElementById('btn-checkout');
    btn.disabled = true;
    btn.innerText = 'Processing Invoice...';

    const payload = {
        customerId: selectedCustomer.customer_id || selectedCustomer.id,
        items: cart,
        pointsToRedeem: totals.redeemPts,
        exchangeDiscount: totals.exchangeOff,
        voucherCode: appliedVoucher ? appliedVoucher.code : null
    };

    try {
        // Try /api/billing/checkout first, fallback to /api/billing
        let res = await fetch('/api/billing/checkout', {
            method: 'POST',
            headers: authHeaders,
            body: JSON.stringify(payload)
        });

        if (res.status === 404) {
            res = await fetch('/api/billing', {
                method: 'POST',
                headers: authHeaders,
                body: JSON.stringify(payload)
            });
        }

        const data = await res.json();

        if (res.ok && data.success) {
            // Update displayed customer points live
            if (data.newBalance !== undefined) {
                selectedCustomer.loyalty_points = data.newBalance;
                document.getElementById('cust-points-display').innerText = data.newBalance;
            }

            await showTaxInvoice({
                invoiceNumber: data.invoiceId ? `INV-${String(data.invoiceId).padStart(4, '0')}` : `INV-${Date.now().toString().slice(-5)}`,
                customerName: selectedCustomer.full_name || selectedCustomer.name,
                customerPhone: selectedCustomer.phone,
                items: [...cart],
                subtotal: totals.subtotal,
                discount: totals.totalDiscount,
                finalTotal: data.finalAmount ?? totals.finalTotal,
                pointsEarned: data.pointsEarned ?? totals.earnedPoints
            });

            // Reset POS state
            cart = [];
            appliedVoucher = null;
            document.getElementById('redeem-input').value = 0;
            document.getElementById('exchange-input').value = 0;
            document.getElementById('voucher-code-input').value = '';
            document.getElementById('voucher-applied-msg').style.display = 'none';
            renderCart();
        } else {
            alert(data.message || 'Billing failed. Check if a serial number already exists.');
        }
    } catch (err) {
        console.error('Checkout error:', err);
        alert('Server error while generating bill.');
    } finally {
        btn.disabled = false;
        btn.innerText = 'Generate Bill & Register Warranties';
    }
});

// 7. Populate & Display Printable GST Tax Invoice Modal
async function showTaxInvoice(inv) {
    try {
        const res = await fetch('/api/settings', { headers: authHeaders });
        const data = await res.json();
        if (data.success && data.settings) {
            document.getElementById('inv-store-name').innerText = data.settings.store_name;
            document.getElementById('inv-store-address').innerText = data.settings.store_address;
            document.getElementById('inv-store-gst').innerText = data.settings.gstin;
            document.getElementById('inv-store-phone').innerText = data.settings.contact_phone;
        }
    } catch (e) { /* Keeps Moosapet default fallback */ }

    document.getElementById('inv-number').innerText = inv.invoiceNumber;
    document.getElementById('inv-date').innerText = new Date().toLocaleDateString('en-IN');
    document.getElementById('inv-cust-name').innerText = inv.customerName;
    document.getElementById('inv-cust-phone').innerText = inv.customerPhone;
    document.getElementById('inv-points-earned').innerText = inv.pointsEarned;

    document.getElementById('inv-items-body').innerHTML = inv.items.map(item => `
        <tr style="border-bottom:1px solid #f1f5f9;">
            <td style="padding:8px 4px; font-weight:600;">${item.modelName}</td>
            <td style="padding:8px 4px; font-family:monospace; color:#e31837;">${item.serialNumber}</td>
            <td style="padding:8px 4px; text-align:right;">₹${item.price.toFixed(2)}</td>
        </tr>
    `).join('');

    document.getElementById('inv-subtotal').innerText = `₹${inv.subtotal.toFixed(2)}`;
    document.getElementById('inv-discount').innerText = `-₹${inv.discount.toFixed(2)}`;
    document.getElementById('inv-grand-total').innerText = `₹${inv.finalTotal.toFixed(2)}`;

    document.getElementById('invoice-modal').style.display = 'flex';
}

loadProducts();