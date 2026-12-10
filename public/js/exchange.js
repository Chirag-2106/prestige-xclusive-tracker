const token = localStorage.getItem('token');
const userStr = localStorage.getItem('user');

if (!token || !userStr) {
    window.location.href = 'login.html';
}

const user = JSON.parse(userStr || '{}');
document.querySelector('.user-name').innerText = `${user.username} (${user.role})`;

document.querySelector('.logout-link').addEventListener('click', (e) => {
    e.preventDefault();
    localStorage.clear();
    window.location.href = 'login.html';
});

const form = document.getElementById('exchange-form');
const tableBody = document.getElementById('exchange-table-body');

async function loadExchanges() {
    try {
        const res = await fetch('/api/exchange', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();

        if (data.success && data.exchanges.length > 0) {
            tableBody.innerHTML = data.exchanges.map(e => `
                <tr style="border-bottom: 1px solid #e2e8f0; font-size: 13.5px;">
                    <td style="padding: 12px 10px;"><span class="voucher-badge">${e.voucher_code}</span></td>
                    <td style="padding: 12px 10px;">
                        <strong>${e.customer_name}</strong><br>
                        <small style="color:#64748b;">${e.customer_phone}</small>
                    </td>
                    <td style="padding: 12px 10px;">
                        ${e.old_appliance_type}<br>
                        <small style="color:#64748b;">(${e.brand} - ${e.condition_grade})</small>
                    </td>
                    <td style="padding: 12px 10px; font-weight:700; color:var(--accent-green);">₹${parseFloat(e.valuation_amount).toFixed(2)}</td>
                    <td style="padding: 12px 10px;"><span class="status-badge status-${e.status}">${e.status}</span></td>
                </tr>
            `).join('');
        } else {
            tableBody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:24px; color:#64748b;">No exchange vouchers issued yet.</td></tr>`;
        }
    } catch (err) {
        console.error('Error fetching exchanges:', err);
    }
}

form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const payload = {
        customerPhone: document.getElementById('exch-phone').value.trim(),
        applianceType: document.getElementById('exch-type').value,
        brand: document.getElementById('exch-brand').value.trim(),
        conditionGrade: document.getElementById('exch-condition').value,
        weightKg: document.getElementById('exch-weight').value
    };

    try {
        const res = await fetch('/api/exchange', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(payload)
        });

        const result = await res.json();
        if (result.success) {
            alert(`Exchange Voucher Generated!\nCode: ${result.voucherCode}\nValuation Discount: ₹${result.valuationAmount}\n\nUse this in Transactions & Billing!`);
            form.reset();
            loadExchanges();
        } else {
            alert(result.message || 'Error processing exchange.');
        }
    } catch (err) {
        alert('Server error issuing exchange voucher.');
    }
});

loadExchanges();