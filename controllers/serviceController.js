const db = require('../config/db');

// 1. Get all tickets
exports.getTickets = async (req, res) => {
    try {
        const [tickets] = await db.query(`
            SELECT t.*, w.serial_number, w.status AS warranty_status,
                   c.name AS customer_name, c.phone AS customer_phone,
                   p.model_name
            FROM service_tickets t
            JOIN warranties w ON t.warranty_id = w.warranty_id
            JOIN customers c ON t.customer_id = c.customer_id
            JOIN products p ON w.product_id = p.product_id
            ORDER BY t.created_at DESC
        `);
        res.json({ success: true, tickets });
    } catch (err) {
        console.error('Fetch tickets error:', err);
        res.status(500).json({ success: false, message: 'Database error fetching tickets.' });
    }
};

// 2. Create new service ticket
exports.createTicket = async (req, res) => {
    try {
        const { serialNumber, issueDescription, repairCost = 0, technicianNotes } = req.body;

        if (!serialNumber || !issueDescription) {
            return res.status(400).json({ success: false, message: 'Serial number and issue description are required.' });
        }

        // Find warranty and customer ID
        const [[warranty]] = await db.query(
            'SELECT warranty_id, customer_id, warranty_expiry_date FROM warranties WHERE serial_number = ?',
            [serialNumber.trim()]
        );

        if (!warranty) {
            return res.status(404).json({ success: false, message: 'No registered appliance found with this serial number.' });
        }

        const [result] = await db.query(
            `INSERT INTO service_tickets (warranty_id, customer_id, issue_description, repair_cost, technician_notes)
             VALUES (?, ?, ?, ?, ?)`,
            [warranty.warranty_id, warranty.customer_id, issueDescription, parseFloat(repairCost) || 0, technicianNotes || null]
        );

        res.status(201).json({
            success: true,
            message: 'Service ticket logged successfully.',
            ticketId: result.insertId
        });
    } catch (err) {
        console.error('Create ticket error:', err);
        res.status(500).json({ success: false, message: 'Error logging repair ticket.' });
    }
};

// 3. Update ticket status
exports.updateTicketStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        await db.query('UPDATE service_tickets SET status = ? WHERE ticket_id = ?', [status, id]);
        res.json({ success: true, message: 'Ticket status updated.' });
    } catch (err) {
        console.error('Update ticket error:', err);
        res.status(500).json({ success: false, message: 'Error updating ticket status.' });
    }
};