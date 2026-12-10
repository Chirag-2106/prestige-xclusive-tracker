const db = require('../config/db');

// 1. Get products list for dropdown
exports.getProducts = async (req, res) => {
    try {
        const [products] = await db.query('SELECT * FROM products ORDER BY category, model_name');
        res.json({ success: true, products });
    } catch (err) {
        console.error('Fetch products error:', err);
        res.status(500).json({ success: false, message: 'Database error fetching products.' });
    }
};

// 2. Process checkout transaction
exports.processBill = async (req, res) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        const { customerId, items, pointsToRedeem = 0, exchangeDiscount = 0 } = req.body;
        const userId = req.user.userId; // From JWT auth token

        if (!customerId || !items || items.length === 0) {
            return res.status(400).json({ success: false, message: 'Customer and items are required.' });
        }

        // Calculate total amount
        let subtotal = 0;
        for (const item of items) {
            subtotal += parseFloat(item.price);
        }

        // Validate customer & points balance
        const [[customer]] = await connection.query('SELECT loyalty_points FROM customers WHERE customer_id = ?', [customerId]);
        if (!customer) {
            await connection.rollback();
            return res.status(404).json({ success: false, message: 'Customer not found.' });
        }

        const redeemablePoints = parseInt(pointsToRedeem) || 0;
        if (redeemablePoints > customer.loyalty_points) {
            await connection.rollback();
            return res.status(400).json({ success: false, message: 'Insufficient loyalty points balance.' });
        }

        const discount = redeemablePoints + (parseFloat(exchangeDiscount) || 0);
        const finalAmount = Math.max(0, subtotal - discount);

        // 1 point earned per ₹100 spent on final bill
        const pointsEarned = Math.floor(finalAmount / 100);

        // 1. Create Invoice record
        const [invoiceResult] = await connection.query(
            `INSERT INTO invoices (customer_id, user_id, total_amount, points_earned, points_redeemed, final_amount) 
             VALUES (?, ?, ?, ?, ?, ?)`,
            [customerId, userId, subtotal, pointsEarned, redeemablePoints, finalAmount]
        );
        const invoiceId = invoiceResult.insertId;

        // 2. Insert Warranties for each appliance purchased
        for (const item of items) {
            const [[product]] = await connection.query(
                'SELECT default_warranty_months FROM products WHERE product_id = ?',
                [item.productId]
            );
            const months = product ? product.default_warranty_months : 12;

            await connection.query(
                `INSERT INTO warranties (invoice_id, customer_id, product_id, serial_number, purchase_date, warranty_expiry_date, status)
                 VALUES (?, ?, ?, ?, CURDATE(), DATE_ADD(CURDATE(), INTERVAL ? MONTH), 'Active')`,
                [invoiceId, customerId, item.productId, item.serialNumber, months]
            );
        }

        // 3. Update customer's loyalty points balance & recalculate membership tier
        const updatedPoints = customer.loyalty_points - redeemablePoints + pointsEarned;
        let tier = 'Bronze';
        if (updatedPoints >= 800) tier = 'Gold';
        else if (updatedPoints >= 400) tier = 'Silver';

        await connection.query(
            'UPDATE customers SET loyalty_points = ?, membership_tier = ? WHERE customer_id = ?',
            [updatedPoints, tier, customerId]
        );

        await connection.commit();

        res.status(201).json({
            success: true,
            message: 'Invoice created and warranties registered successfully!',
            invoiceId,
            finalAmount,
            pointsEarned,
            newBalance: updatedPoints
        });
    } catch (err) {
        await connection.rollback();
        console.error('Billing error:', err);
        res.status(500).json({ 
            success: false, 
            message: err.code === 'ER_DUP_ENTRY' ? 'An appliance serial number entered is already registered.' : 'Server error processing transaction.' 
        });
    } finally {
        connection.release();
    }
};