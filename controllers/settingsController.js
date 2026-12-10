const db = require('../config/db');
    const bcrypt = require('bcryptjs');

// 1. Get showroom details & users list
exports.getSettings = async (req, res) => {
    try {
        const [[showroom]] = await db.query('SELECT * FROM showroom_settings WHERE id = 1');
        const [users] = await db.query('SELECT user_id, username, email, role, created_at FROM users ORDER BY user_id ASC');
        res.json({ success: true, showroom, users });
    } catch (err) {
        console.error('Get settings error:', err);
        res.status(500).json({ success: false, message: 'Failed to fetch settings.' });
    }
};
    
// 2. Update showroom details
exports.updateShowroom = async (req, res) => {
    try {
        const { store_name, store_code, gstin, contact_phone, contact_email, address, loyalty_reward_rate } = req.body;
        
        await db.query(`
            UPDATE showroom_settings SET 
                store_name = ?, 
                store_code = ?, 
                gstin = ?, 
                contact_phone = ?, 
                contact_email = ?, 
                address = ?, 
                loyalty_reward_rate = ?
            WHERE id = 1
        `, [store_name, store_code, gstin, contact_phone, contact_email, address, loyalty_reward_rate]);

        res.json({ success: true, message: 'Showroom details updated.' });
    } catch (err) {
        console.error('Update showroom error:', err);
        res.status(500).json({ success: false, message: 'Database error updating settings.' });
    }
};

// 3. Change password for current logged-in user
exports.changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const userId = req.user.user_id;

        const [[user]] = await db.query('SELECT password_hash FROM users WHERE user_id = ?', [userId]);
        const match = await bcrypt.compare(currentPassword, user.password_hash);
        if (!match) {
            return res.status(400).json({ success: false, message: 'Current password does not match.' });
        }

        const newHash = await bcrypt.hash(newPassword, 10);
        await db.query('UPDATE users SET password_hash = ? WHERE user_id = ?', [newHash, userId]);

        res.json({ success: true, message: 'Password updated successfully!' });
    } catch (err) {
        console.error('Change password error:', err);
        res.status(500).json({ success: false, message: 'Error changing password.' });
    }
};
