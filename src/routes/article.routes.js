const express = require('express');
const router = express.Router();
const articleController = require('../controller/article.controller');

router.get('/article', articleController.getAllArticle);
router.get('/article/articleById', articleController.getArticleById);
router.get('/article/content', articleController.getContent);
router.post('/article/subscribe', articleController.subscribeEmail);

module.exports = router;

