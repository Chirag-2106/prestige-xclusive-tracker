const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();
require('./config/db');

const app = express();

// --- 1. Global Middleware ---
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- 2. Serve Static Assets (HTML, CSS, JS, Images) ---
app.use(express.static(path.join(__dirname, 'public')));

// --- 3. API Routes (mounted after static files) ---
app.use('/api/dashboard', require('./routes/dashboardRoutes'));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/customers', require('./routes/customerRoutes'));
app.use('/api/billing', require('./routes/billingRoutes'));
app.use('/api/warranties', require('./routes/warrantyRoutes'));
app.use('/api/service', require('./routes/serviceRoutes'));
app.use('/api/exchange', require('./routes/exchangeRoutes'));
app.use('/api/settings', require('./routes/settingsRoutes'));

// --- 4. Server Listener (Local Development Only) ---
if (require.main === module) {
    const PORT = process.env.PORT || 5050;

    const server = app.listen(PORT, () => {
        console.log(`Server running at http://localhost:${PORT}`);
    });

    server.on('error', (err) => {
        if (err.code === 'EADDRINUSE') {
            const fallbackPort = 5055;
            console.warn(`Port ${PORT} is busy, switching to http://localhost:${fallbackPort}`);
            app.listen(fallbackPort, () => {
                console.log(`Server running at http://localhost:${fallbackPort}`);
            });
        } else {
            console.error('Server error:', err);
        }
    });
}

module.exports = app;