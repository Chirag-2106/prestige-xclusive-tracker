const express = require('express');
const router = express.Router();
const exchangeController = require('../controllers/exchangeController');
const verifyToken = require('../middleware/authMiddleware');

router.get('/', verifyToken, exchangeController.getExchanges);
router.post('/', verifyToken, exchangeController.createExchange);
router.get('/verify/:code', verifyToken, exchangeController.verifyVoucher);

module.exports = router;