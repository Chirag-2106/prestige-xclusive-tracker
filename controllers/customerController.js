const db = require('../config/db');

// Get all customers or search by phone/name
exports.getCustomers = async (req, res) => {
    try {
        const search = req.query.search;
        let sql = 'SELECT * FROM customers';
        let params = [];

        if (search && search.trim() !== '') {
            sql += ' WHERE phone LIKE ? OR name LIKE ?';
            params.push(`%${search.trim()}%`, `%${search.trim()}%`);
        }

        sql += ' ORDER BY customer_id DESC';

        const [rows] = await db.query(sql, params);
        return res.json({ success: true, customers: rows });
    } catch (err) {
        console.error('Fetch customers error:', err);
        return res.status(500).json({ success: false, message: 'Database error fetching customers.' });
    }
};

// Register customer
exports.createCustomer = async (req, res) => {
    try {
        const { name, phone, email, address } = req.body;

        if (!name || !phone) {
            return res.status(400).json({ success: false, message: 'Name and phone are required.' });
        }

        const [existing] = await db.query('SELECT customer_id FROM customers WHERE phone = ?', [phone]);
        if (existing.length > 0) {
            return res.status(400).json({ success: false, message: 'Customer with this phone number already exists.' });
        }

        const [result] = await db.query(
            'INSERT INTO customers (name, phone, email, address) VALUES (?, ?, ?, ?)',
            [name, phone, email || null, address || null]
        );

        return res.status(201).json({
            success: true,
            message: 'Customer registered successfully.',
            customerId: result.insertId
        });
    } catch (err) {
        console.error('Create customer error:', err);
        return res.status(500).json({ success: false, message: 'Database error creating customer.' });
    }
};

// Get single customer details
exports.getCustomerDetails = async (req, res) => {
    try {
        const { id } = req.params;
        const [rows] = await db.query('SELECT * FROM customers WHERE customer_id = ?', [id]);
        if (rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Customer not found.' });
        }

        const [warranties] = await db.query(
            `SELECT w.*, p.model_name 
             FROM warranties w 
             JOIN products p ON w.product_id = p.product_id 
             WHERE w.customer_id = ?`,
            [id]
        );

        return res.json({ success: true, customer: rows[0], warranties });
    } catch (err) {
        console.error('Get customer details error:', err);
        return res.status(500).json({ success: false, message: 'Database error retrieving details.' });
    }
};