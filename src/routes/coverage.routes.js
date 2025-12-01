const express = require('express');
const router = express.Router();
const coverageController = require('../controller/coverage.controller');

// Get all provinces
router.get('/coverage/province', coverageController.getProvinces); 

// Get cities by province ID
router.get('/coverage/city', coverageController.getCities); 

// Check coverage for a city
router.get('/coverage/check', coverageController.checkCoverage);

module.exports = router;