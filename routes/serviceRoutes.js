const express = require('express');
const router = express.Router();
const serviceController = require('../controllers/serviceController');
const verifyToken = require('../middleware/authMiddleware');

router.get('/', verifyToken, serviceController.getTickets);
router.post('/', verifyToken, serviceController.createTicket);
router.patch('/:id/status', verifyToken, serviceController.updateTicketStatus);

module.exports = router;