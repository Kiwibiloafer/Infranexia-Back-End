const express = require('express');
const router = express.Router();
const articleController = require('../controller/article.controller');

router.get('/article', articleController.getAllArticle);
router.get('/article/articleById', articleController.getArticleById);
router.post('/article/content', articleController.getContent);

module.exports = router;

