const express = require('express');
const router = express.Router();
const warrantyController = require('../controllers/warrantyController');
const verifyToken = require('../middleware/authMiddleware');

router.get('/', verifyToken, warrantyController.getWarranties);
router.get('/lookup/:serial', verifyToken, warrantyController.lookupSerial);

module.exports = router;