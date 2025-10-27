const express = require('express');
const router = express.Router();
const coverageController = require('../controller/coverage.controller');

// Get all provinces
router.get('/provinces', coverageController.getProvinces);

// Get cities by province ID
router.post('/cities', coverageController.getCities);

// Check coverage for a city
router.post('/check', coverageController.checkCoverage);

module.exports = router;