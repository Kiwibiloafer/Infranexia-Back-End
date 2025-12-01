const express = require('express');
const router = express.Router();
const solutionController = require('../controller/solution.controller');

router.get('/solution', solutionController.getSolution);

module.exports = router;
