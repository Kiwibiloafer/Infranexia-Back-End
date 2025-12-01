const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const getAllArticle = async (req, res) => {
    try {
        const src = { ...(req.query || {}), ...(req.body || {}) };
        const lang = (src.lang || 'idn');

        const articles = await prisma.article.findMany({
            where: {
                id_status: 4 // Only get published articles
            },
            include: {
                type: true,
                category: true,
                thumbnail: {
                    select: {
                        path: true
                    }
                }
            },
            orderBy: {
                createAt: 'desc'
            }
        });

        // Format the response
        const formattedArticles = articles.map(article => ({
            id: article.id.toString(),
            title: lang.toLowerCase() === 'idn' ? article.title_idn : (article.title_eng || article.title_idn),
            summary: lang.toLowerCase() === 'idn' ? (article.summary_idn || '') : (article.summary_eng || article.summary_idn || ''),
            type: article.type ? (lang.toLowerCase() === 'idn' ? article.type.type_idn : (article.type.type_eng || article.type.type_idn)) : '',
            category: article.category?.name || '',
            imagePath: article.thumbnail?.path || '',
            date: article.createAt.toISOString().split('T')[0] // Format: YYYY-MM-DD
        }));

        res.status(200).json({
            status_code: 200,
            info: 'berhasil fetch data article',
            data: formattedArticles
        });

    } catch (error) {
        console.error('Error in getAllArticle:', error);
        res.status(500).json({
            status_code: 500,
            info: 'Internal server error',
            data: null
        });
    }
};

const getArticleById = async (req, res) => {
    try {
        const src = { ...(req.query || {}), ...(req.body || {}) };
        const lang = (src.lang || 'idn');
        const id = src.id;

        if (!id) {
            return res.status(400).json({
                status_code: 400,
                info: 'Article ID is required',
                data: null
            });
        }

        const article = await prisma.article.findUnique({
            where: {
                id: parseInt(id)
            },
            include: {
                type: {
                    select: {
                        type_idn: true,
                        type_eng: true
                    }
                },
                category: {
                    select: {
                        name: true
                    }
                },
                thumbnail: {
                    select: {
                        path: true
                    }
                }
            }
        });

        if (!article) {
            return res.status(404).json({
                status_code: 404,
                info: 'Article not found',
                data: null
            });
        }

        // Format the response
        const formattedArticle = {
            id: article.id.toString(),
            title: lang.toLowerCase() === 'idn' ? article.title_idn : (article.title_eng || article.title_idn),
            summary: lang.toLowerCase() === 'idn' ? (article.summary_idn || '') : (article.summary_eng || article.summary_idn || ''),
            type: article.type ? (lang.toLowerCase() === 'idn' ? article.type.type_idn : (article.type.type_eng || article.type.type_idn)) : '',
            category: article.category?.name || '',
            thumbnail_path: article.thumbnail?.path || '',
            sequence_type: article.id_sequence_type || '',
            sequence: article.id_sequence || '',
            date: article.createAt.toISOString().split('T')[0] // Format: YYYY-MM-DD
        };

        res.status(200).json({
            status_code: 200,
            info: 'berhasil fetch data article',
            data: formattedArticle
        });

    } catch (error) {
        console.error('Error in getArticleById:', error);
        res.status(500).json({
            status_code: 500,
            info: 'Internal server error',
            data: null
        });
    }
};



const getContent = async (req, res) => {
    try {
        const src = { ...(req.query || {}), ...(req.body || {}) };
        const lang = src.lang || 'idn';
        const type = src.type;
        const id = src.id;

        // Validate required fields
        if (!type || !id) {
            return res.status(400).json({
                status_code: 400,
                info: 'Type and ID are required',
                data: null
            });
        }

        const parsedType = parseInt(type);
        const parsedId = parseInt(id);

        // Type 1: Get text content from article_content (with language filter)
        if (parsedType === 1) {
            const content = await prisma.article_content.findUnique({
                where: { id: parsedId },
                select: { content_idn: true, content_eng: true }
            });

            if (!content) {
                return res.status(404).json({
                    status_code: 404,
                    info: 'Content not found',
                    data: null
                });
            }

            // Get content based on language
            const contentText = lang.toLowerCase() === 'idn' 
                ? (content.content_idn || content.content_eng || '')
                : (content.content_eng || content.content_idn || '');

            return res.status(200).json({
                status_code: 200,
                info: 'berhasil fetch data article content',
                data: { content: contentText }
            });
        }
        // Type 2: Get image paths from article_image
        else if (parsedType === 2) {
            const image = await prisma.article_image.findUnique({
                where: { id: parsedId },
                select: { path: true }
            });

            if (!image) {
                return res.status(404).json({
                    status_code: 404,
                    info: 'Image not found',
                    data: null
                });
            }
            
            return res.status(200).json({
                status_code: 200,
                info: 'berhasil fetch data image',
                data: { content: image.path }
            });
        }
        
        // Invalid type
        return res.status(400).json({
            status_code: 400,
            info: 'Invalid type. Use 1 for content or 2 for images',
            data: null
        });

    } catch (error) {
        console.error('Error in getContent:', error);
        res.status(500).json({
            status_code: 500,
            info: 'Internal server error',
            data: null
        });
    }
};

module.exports = {
    getAllArticle,
    getArticleById,
    getContent
};
