const express = require('express');
const router = express.Router();
const customerController = require('../controllers/customerController');
const verifyToken = require('../middleware/authMiddleware');

// Protect these routes so only logged-in staff can access them
router.get('/', verifyToken, customerController.getCustomers);
router.post('/', verifyToken, customerController.createCustomer);
router.get('/:id', verifyToken, customerController.getCustomerDetails);

module.exports = router;