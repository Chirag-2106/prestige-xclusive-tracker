const token = localStorage.getItem('token');
const userStr = localStorage.getItem('user');

if (!token || !userStr) {
    window.location.href = 'login.html';
}

const user = JSON.parse(userStr || '{}');
document.querySelector('.user-name').innerText = `${user.username} (${user.role})`;

// Logout Handler
document.querySelector('.logout-link').addEventListener('click', (e) => {
    e.preventDefault();
    localStorage.clear();
    window.location.href = 'login.html';
});

// Modal Logic
const modal = document.getElementById('customer-modal');
const openModalBtn = document.getElementById('open-register-modal');
const closeModalBtn = document.getElementById('close-modal');
const addCustomerForm = document.getElementById('add-customer-form');
const searchInput = document.getElementById('customer-search');
const tableBody = document.getElementById('customers-table-body');

openModalBtn.addEventListener('click', () => modal.style.display = 'flex');
closeModalBtn.addEventListener('click', () => modal.style.display = 'none');

// Fetch Customers List
async function loadCustomers(searchTerm = '') {
    try {
        const url = searchTerm ? `/api/customers?search=${encodeURIComponent(searchTerm)}` : '/api/customers';
        const res = await fetch(url, {
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` 
            }
        });

        // If JWT token has expired or is invalid
        if (res.status === 401 || res.status === 403) {
            console.warn('Session expired or invalid token. Redirecting to login.');
            localStorage.clear();
            window.location.href = 'login.html';
            return;
        }

        const data = await res.json();
        console.log('Customer API Response:', data);

        if (data.success && data.customers && data.customers.length > 0) {
            tableBody.innerHTML = data.customers.map(c => `
                <tr>
                    <td>#${c.customer_id}</td>
                    <td><strong>${c.name}</strong></td>
                    <td>${c.phone}</td>
                    <td><span class="tier-badge tier-${c.membership_tier}">${c.membership_tier}</span></td>
                    <td><strong>${c.loyalty_points}</strong> pts</td>
                    <td>${new Date(c.created_at).toLocaleDateString()}</td>
                </tr>
            `).join('');
        } else {
            tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center;">No customers found.</td></tr>`;
        }
    } catch (err) {
        console.error('Error in loadCustomers:', err);
        tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:red;">Failed to load records.</td></tr>`;
    }
}

// Search debounce
searchInput.addEventListener('input', (e) => {
    loadCustomers(e.target.value.trim());
});

// Handle New Customer Submit
addCustomerForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const payload = {
        name: document.getElementById('cust-name').value.trim(),
        phone: document.getElementById('cust-phone').value.trim(),
        email: document.getElementById('cust-email').value.trim(),
        address: document.getElementById('cust-address').value.trim()
    };

    try {
        const res = await fetch('/api/customers', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(payload)
        });

        const result = await res.json();
        if (result.success) {
            alert('Customer profile created successfully!');
            addCustomerForm.reset();
            modal.style.display = 'none';
            loadCustomers();
        } else {
            alert(result.message || 'Error registering customer.');
        }
    } catch (err) {
        alert('Server error creating customer.');
    }
});

// Initial load
loadCustomers();