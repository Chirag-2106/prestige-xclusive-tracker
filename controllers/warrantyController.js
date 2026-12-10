const db = require('../config/db');

// 1. Get all warranties or search by serial number / customer phone
exports.getWarranties = async (req, res) => {
    try {
        const { search } = req.query;
        let query = `
            SELECT w.warranty_id, w.serial_number, w.purchase_date, w.warranty_expiry_date, w.status,
                   c.name AS customer_name, c.phone AS customer_phone,
                   p.model_name, p.category,
                   DATEDIFF(w.warranty_expiry_date, CURDATE()) AS days_remaining
            FROM warranties w
            JOIN customers c ON w.customer_id = c.customer_id
            JOIN products p ON w.product_id = p.product_id
        `;
        let params = [];

        if (search && search.trim() !== '') {
            query += ' WHERE w.serial_number LIKE ? OR c.phone LIKE ? OR c.name LIKE ?';
            const term = `%${search.trim()}%`;
            params.push(term, term, term);
        }

        query += ' ORDER BY w.warranty_expiry_date ASC';

        const [warranties] = await db.query(query, params);
        res.json({ success: true, warranties });
    } catch (err) {
        console.error('Fetch warranties error:', err);
        res.status(500).json({ success: false, message: 'Database error fetching warranties.' });
    }
};

// 2. Lookup single serial number directly
exports.lookupSerial = async (req, res) => {
    try {
        const { serial } = req.params;
        const [rows] = await db.query(`
            SELECT w.*, c.name AS customer_name, c.phone, c.email, p.model_name, p.category,
                   DATEDIFF(w.warranty_expiry_date, CURDATE()) AS days_remaining
            FROM warranties w
            JOIN customers c ON w.customer_id = c.customer_id
            JOIN products p ON w.product_id = p.product_id
            WHERE w.serial_number = ?
        `, [serial]);

        if (rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Appliance serial number not found.' });
        }

        res.json({ success: true, warranty: rows[0] });
    } catch (err) {
        console.error('Serial lookup error:', err);
        res.status(500).json({ success: false, message: 'Error checking serial number.' });
    }
};