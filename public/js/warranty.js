const token = localStorage.getItem('token');
const userStr = localStorage.getItem('user');

if (!token || !userStr) {
    window.location.href = 'login.html';
}

const user = JSON.parse(userStr || '{}');
document.querySelector('.user-name').innerText = `${user.username} (${user.role})`;

// Logout
document.querySelector('.logout-link').addEventListener('click', (e) => {
    e.preventDefault();
    localStorage.clear();
    window.location.href = 'login.html';
});

const searchInput = document.getElementById('warranty-search');
const tableBody = document.getElementById('warranty-table-body');

async function loadWarranties(search = '') {
    try {
        const url = search ? `/api/warranties?search=${encodeURIComponent(search)}` : '/api/warranties';
        const res = await fetch(url, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();

        if (data.success && data.warranties.length > 0) {
            tableBody.innerHTML = data.warranties.map(w => {
                let badgeClass = 'status-Active';
                let displayStatus = 'Active';

                if (w.days_remaining <= 0) {
                    badgeClass = 'status-Expired';
                    displayStatus = 'Expired';
                } else if (w.days_remaining <= 30) {
                    badgeClass = 'status-Expiring';
                    displayStatus = 'Expiring Soon';
                }

                return `
                    <tr>
                        <td><span class="serial-badge">${w.serial_number}</span></td>
                        <td><strong>${w.model_name}</strong></td>
                        <td>
                            <div class="customer-meta">
                                <span class="customer-name">${w.customer_name}</span>
                                <span class="customer-phone">${w.customer_phone}</span>
                            </div>
                        </td>
                        <td>${new Date(w.purchase_date).toLocaleDateString()}</td>
                        <td>${new Date(w.warranty_expiry_date).toLocaleDateString()}</td>
                        <td>${w.days_remaining > 0 ? `${w.days_remaining} days` : '0 days'}</td>
                        <td><span class="warranty-status ${badgeClass}">${displayStatus}</span></td>
                    </tr>
                `;
            }).join('');
        } else {
            tableBody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding: 24px; color: #64748b;">No warranty records match your query.</td></tr>`;
        }
    } catch (err) {
        console.error('Error fetching warranties:', err);
        tableBody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding: 24px; color: red;">Failed to retrieve warranty entries.</td></tr>`;
    }
}

searchInput.addEventListener('input', (e) => {
    loadWarranties(e.target.value.trim());
});

loadWarranties();