const express = require('express');
const router = express.Router();
const contactController = require('../controller/contact.controller');

router.post('/contact', contactController.contactUs);
router.get('/contact/topic', contactController.getTopic);

module.exports = router; 
