const express = require('express');
const router = express.Router();
const billingController = require('../controllers/billingController');
const verifyToken = require('../middleware/authMiddleware');

router.get('/products', verifyToken, billingController.getProducts);
router.post('/checkout', verifyToken, billingController.processBill);

module.exports = router;