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

async function loadSettings() {
    try {
        const res = await fetch('/api/settings', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();

        if (data.success) {
            const s = data.showroom;
            document.getElementById('store-name').value = s.store_name || '';
            document.getElementById('store-code').value = s.store_code || '';
            document.getElementById('store-gstin').value = s.gstin || '';
            document.getElementById('store-phone').value = s.contact_phone || '';
            document.getElementById('store-email').value = s.contact_email || '';
            document.getElementById('store-address').value = s.address || '';
            document.getElementById('store-loyalty').value = s.loyalty_reward_rate || 0.05;

            const usersTbody = document.getElementById('users-table-body');
            usersTbody.innerHTML = data.users.map(u => `
                <tr style="border-bottom: 1px solid #f1f5f9;">
                    <td style="padding:10px 4px;"><strong>${u.username}</strong></td>
                    <td style="padding:10px 4px; color:#64748b;">${u.email}</td>
                    <td style="padding:10px 4px;"><span class="user-tag">${u.role}</span></td>
                </tr>
            `).join('');
        }
    } catch (err) {
        console.error('Error loading settings:', err);
    }
}

// Showroom profile update
document.getElementById('showroom-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
        store_name: document.getElementById('store-name').value,
        store_code: document.getElementById('store-code').value,
        gstin: document.getElementById('store-gstin').value,
        contact_phone: document.getElementById('store-phone').value,
        contact_email: document.getElementById('store-email').value,
        address: document.getElementById('store-address').value,
        loyalty_reward_rate: document.getElementById('store-loyalty').value
    };

    try {
        const res = await fetch('/api/settings/showroom', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(payload)
        });
        const result = await res.json();
        alert(result.message);
    } catch (err) {
        alert('Failed to update showroom settings.');
    }
});

// Password change
document.getElementById('password-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const currentPassword = document.getElementById('cur-pass').value;
    const newPassword = document.getElementById('new-pass').value;

    try {
        const res = await fetch('/api/settings/change-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ currentPassword, newPassword })
        });
        const result = await res.json();
        if (result.success) {
            alert('Password changed successfully!');
            document.getElementById('password-form').reset();
        } else {
            alert(result.message);
        }
    } catch (err) {
        alert('Server error changing password.');
    }
});

loadSettings();
