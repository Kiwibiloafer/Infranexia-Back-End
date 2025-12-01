const express = require('express');
const router = express.Router();
const managementController = require('../controller/management.controller');

router.get('/management', managementController.getManagement);

module.exports = router;
