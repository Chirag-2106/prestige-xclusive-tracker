const db = require('../config/db');

exports.getExchanges = async (req, res) => {
    try {
        const [exchanges] = await db.query(`
            SELECT e.*, c.name AS customer_name, c.phone AS customer_phone
            FROM exchange_evaluations e
            JOIN customers c ON e.customer_id = c.customer_id
            ORDER BY e.created_at DESC
        `);
        res.json({ success: true, exchanges });
    } catch (err) {
        console.error('Fetch exchanges error:', err);
        res.status(500).json({ success: false, message: 'Database error fetching exchanges.' });
    }
};

exports.createExchange = async (req, res) => {
    try {
        const { customerPhone, applianceType, brand, conditionGrade, weightKg } = req.body;

        if (!customerPhone || !applianceType) {
            return res.status(400).json({ success: false, message: 'Customer phone and appliance type are required.' });
        }

        const [[customer]] = await db.query('SELECT customer_id FROM customers WHERE phone = ?', [customerPhone.trim()]);
        if (!customer) {
            return res.status(404).json({ success: false, message: 'Customer not found. Register customer first.' });
        }

        let baseValue = 300;
        if (applianceType.includes('Pressure Cooker')) baseValue = 500;
        else if (applianceType.includes('Gas Stove')) baseValue = 750;
        else if (applianceType.includes('Mixer Grinder')) baseValue = 600;
        else if (applianceType.includes('Induction')) baseValue = 450;

        let multiplier = 1.0;
        if (conditionGrade === 'Working') multiplier = 1.25;
        if (conditionGrade === 'Good') multiplier = 1.5;

        const valuation = Math.round(baseValue * multiplier);
        const voucherCode = `PEX-${Date.now().toString().slice(-6)}`;

        const [result] = await db.query(
            `INSERT INTO exchange_evaluations 
             (customer_id, old_appliance_type, brand, condition_grade, estimated_weight_kg, valuation_amount, voucher_code, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'Issued')`,
            [customer.customer_id, applianceType, brand || 'Generic', conditionGrade, parseFloat(weightKg) || 0, valuation, voucherCode]
        );

        res.status(201).json({
            success: true,
            message: 'Exchange voucher issued successfully!',
            voucherCode,
            valuationAmount: valuation,
            exchangeId: result.insertId
        });
    } catch (err) {
        console.error('Create exchange error:', err);
        res.status(500).json({ success: false, message: 'Error processing exchange voucher.' });
    }
};

exports.verifyVoucher = async (req, res) => {
    try {
        const { code } = req.params;
        const [[voucher]] = await db.query(
            `SELECT e.*, c.name AS customer_name, c.phone AS customer_phone 
             FROM exchange_evaluations e
             JOIN customers c ON e.customer_id = c.customer_id
             WHERE e.voucher_code = ?`,
            [code.trim()]
        );

        if (!voucher) {
            return res.status(404).json({ success: false, message: 'Invalid voucher code.' });
        }
        if (voucher.status !== 'Issued') {
            return res.status(400).json({ success: false, message: `Voucher is already ${voucher.status}.` });
        }

        res.json({ success: true, voucher });
    } catch (err) {
        console.error('Verify voucher error:', err);
        res.status(500).json({ success: false, message: 'Error verifying voucher.' });
    }
};