const express = require('express');
const router = express.Router();
const solutionController = require('../controller/solution.controller');

router.get('/solution', solutionController.getSolution);
router.get('/solution-highlight', solutionController.getSolutionHighlight);

module.exports = router;
