const db = require('../config/db');

// Fetch metric counts and recent alerts for index.html
exports.getDashboardStats = async (req, res) => {
    try {
        // 1. Total Customers
        const [[{ totalCustomers }]] = await db.query(
            'SELECT COUNT(*) AS totalCustomers FROM customers'
        );

        // 2. Active Warranties
        const [[{ activeWarranties }]] = await db.query(
            "SELECT COUNT(*) AS activeWarranties FROM warranties WHERE status = 'Active'"
        );

        // 3. Warranties Expiring Soon (Within next 30 days)
        const [[{ expiringSoon }]] = await db.query(
            `SELECT COUNT(*) AS expiringSoon FROM warranties 
             WHERE warranty_expiry_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)`
        );

        // 4. Active Exchanges
        const [[{ activeExchanges }]] = await db.query(
            'SELECT COUNT(*) AS activeExchanges FROM exchange_entries'
        );

        // 5. Recent Expiring Alerts (Top 4)
        const [recentAlerts] = await db.query(
            `SELECT w.serial_number, p.model_name, 
                    DATEDIFF(w.warranty_expiry_date, CURDATE()) AS days_left
             FROM warranties w
             JOIN products p ON w.product_id = p.product_id
             WHERE w.warranty_expiry_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)
             ORDER BY w.warranty_expiry_date ASC
             LIMIT 4`
        );

        res.json({
            success: true,
            stats: {
                totalCustomers,
                activeWarranties,
                expiringSoon,
                activeExchanges
            },
            recentAlerts
        });
    } catch (error) {
        console.error('Error fetching dashboard stats:', error);
        res.status(500).json({ success: false, message: 'Server error retrieving dashboard data' });
    }
};