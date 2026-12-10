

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

const form = document.getElementById('service-form');
const tableBody = document.getElementById('tickets-table-body');

async function loadTickets() {
    try {
        const res = await fetch('/api/service', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();

        if (data.success && data.tickets.length > 0) {
            tableBody.innerHTML = data.tickets.map(t => `
                <tr style="border-bottom: 1px solid #e2e8f0; font-size: 13px;">
                    <td style="padding: 12px 10px;">#${t.ticket_id}</td>
                    <td style="padding: 12px 10px;">
                        <code style="font-weight:600;">${t.serial_number}</code><br>
                        <small style="color:#64748b;">${t.model_name}</small>
                    </td>
                    <td style="padding: 12px 10px;">
                        <strong>${t.customer_name}</strong><br>
                        <small style="color:#64748b;">${t.customer_phone}</small>
                    </td>
                    <td style="padding: 12px 10px; max-width: 180px;">${t.issue_description}</td>
                    <td style="padding: 12px 10px;">
                        <span class="ticket-badge ticket-${t.status.replace(' ', '-')}">${t.status}</span>
                    </td>
                    <td style="padding: 12px 10px;">
                        <select onchange="updateStatus(${t.ticket_id}, this.value)" style="padding:4px 8px; border-radius:4px; font-size:12px; border:1px solid #cbd5e1;">
                            <option value="Pending" ${t.status === 'Pending' ? 'selected' : ''}>Pending</option>
                            <option value="In-Progress" ${t.status === 'In-Progress' ? 'selected' : ''}>In-Progress</option>
                            <option value="Completed" ${t.status === 'Completed' ? 'selected' : ''}>Completed</option>
                        </select>
                    </td>
                </tr>
            `).join('');
        } else {
            tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:24px; color:#64748b;">No active repair tickets in workshop queue.</td></tr>`;
        }
    } catch (err) {
        console.error('Error fetching tickets:', err);
    }
}

// Log new repair job
form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const payload = {
        serialNumber: document.getElementById('ticket-serial').value.trim(),
        issueDescription: document.getElementById('ticket-issue').value.trim(),
        repairCost: document.getElementById('ticket-cost').value,
        technicianNotes: document.getElementById('ticket-notes').value.trim()
    };

    try {
        const res = await fetch('/api/service', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(payload)
        });

        const result = await res.json();
        if (result.success) {
            alert(`Service ticket #${result.ticketId} booked successfully!`);
            form.reset();
            loadTickets();
        } else {
            alert(result.message || 'Failed to create ticket.');
        }
    } catch (err) {
        alert('Server error registering repair ticket.');
    }
});

// Update status inline
window.updateStatus = async (ticketId, newStatus) => {
    try {
        const res = await fetch(`/api/service/${ticketId}/status`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ status: newStatus })
        });
        const result = await res.json();
        if (result.success) {
            loadTickets();
        }
    } catch (err) {
        alert('Failed to update status.');
    }
};

loadTickets();