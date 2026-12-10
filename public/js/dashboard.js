    if (localStorage.getItem('theme') === 'dark') {
    document.body.classList.add('dark-mode');
}

const token = localStorage.getItem('token');
if (!token) window.location.href = 'login.html';

const user = JSON.parse(localStorage.getItem('user') || '{}');
document.querySelectorAll('.user-name').forEach(el => {
    if (user.username) el.innerText = user.username;
});

document.querySelectorAll('.logout-link').forEach(el => {
    el.addEventListener('click', (e) => {
        e.preventDefault();
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = 'login.html';
    });
});

async function loadDashboardStats() {
    const headers = { 'Authorization': `Bearer ${token}` };

    try {
        const [custRes, warRes, excRes, srvRes] = await Promise.all([
            fetch('/api/customers', { headers }).catch(() => null),
            fetch('/api/warranties', { headers }).catch(() => null),
            fetch('/api/exchange', { headers }).catch(() => null),
            fetch('/api/service', { headers }).catch(() => null)
        ]);

        const custData = custRes && custRes.ok ? await custRes.json() : [];
        const warData = warRes && warRes.ok ? await warRes.json() : [];
        const excData = excRes && excRes.ok ? await excRes.json() : [];
        const srvData = srvRes && srvRes.ok ? await srvRes.json() : [];

        const customers = Array.isArray(custData) ? custData : (custData.customers || custData.data || []);
        const warranties = Array.isArray(warData) ? warData : (warData.warranties || warData.data || []);
        const exchanges = Array.isArray(excData) ? excData : (excData.exchanges || excData.evaluations || excData.data || []);
        const services = Array.isArray(srvData) ? srvData : (srvData.tickets || srvData.requests || srvData.data || []);

        // Calculate warranties expiring within 30 days
        const now = new Date();
        const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
        const expiringSoon = warranties.filter(w => {
            if (!w.expiry_date) return false;
            const exp = new Date(w.expiry_date);
            return exp >= now && exp <= in30Days;
        }).length;

        const activeExchanges = exchanges.filter(x => String(x.status || '').toLowerCase() !== 'redeemed').length;

        // Update KPI cards (supports explicit IDs or positional fallback for the 4 cards)
        const kpiValues = [customers.length, warranties.length, expiringSoon, activeExchanges];
        const cardNumbers = document.querySelectorAll('.stat-card .stat-value, .stat-card h2, .stat-card .number, .kpi-card h2, .kpi-value');

        if (cardNumbers.length >= 4) {
            kpiValues.forEach((val, i) => { cardNumbers[i].innerText = val; });
        } else {
            const cards = document.querySelectorAll('.stats-grid > div, .kpi-grid > div, .cards-grid > div');
            cards.forEach((card, i) => {
                if (kpiValues[i] !== undefined) {
                    const numEl = Array.from(card.querySelectorAll('h1, h2, h3, p, span, div'))
                        .find(el => el.children.length === 0 && el.innerText.trim() === '0');
                    if (numEl) numEl.innerText = kpiValues[i];
                }
            });
        }

        // Populate Recent Activity Feed with valuation_amount fixed
        const feedEl = document.getElementById('activity-feed') || document.getElementById('recent-activity-body');
        if (feedEl) {
            const activities = [
                ...warranties.slice(0, 3).map(w => `• Warranty activated for Serial <strong>${w.serial_number}</strong>`),
                ...exchanges.slice(0, 2).map(x => `• Exchange voucher <strong>${x.voucher_code}</strong> issued (₹${parseFloat(x.valuation_amount || x.discount_value || x.estimated_value || 0).toFixed(2)})`),
                ...services.slice(0, 3).map(s => `• Service ticket for <strong>${s.serial_number || 'Appliance'}</strong> — Status: <strong>${s.status}</strong>`)
            ];

            feedEl.innerHTML = activities.length > 0
                ? activities.map(a => `<div style="padding:10px 0; border-bottom:1px solid var(--border-color); font-size:13.5px;">${a}</div>`).join('')
                : '<p style="color:#64748b; font-size:13px;">All Moosapet showroom modules active and synced.</p>';
        }
    } catch (err) {
        console.error('Dashboard load error:', err);
    }
}

loadDashboardStats();