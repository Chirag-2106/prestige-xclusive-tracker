const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settingsController');
const verifyToken = require('../middleware/authMiddleware');

router.get('/', verifyToken, settingsController.getSettings);
router.post('/showroom', verifyToken, settingsController.updateShowroom);
router.post('/change-password', verifyToken, settingsController.changePassword);

module.exports = router;
