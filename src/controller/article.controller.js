const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const getAllArticle = async (req, res) => {
    try {
        const { lang = 'idn' } = req.body;

        const articles = await prisma.article.findMany({
            where: {
                id_status: 5 // Only get published articles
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
        const { lang = 'idn', id } = req.body;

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
        const { lang = 'idn', type, id } = req.body;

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

        // Type 1: Get text content from article_content
        if (parsedType === 1) {
            const content = await prisma.article_content.findFirst({
                where: { article_id: parsedId },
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
                info: 'berhasil fetch data article',
                data: { content: contentText }
            });
        }
        // Type 2: Get image paths from article_image
        else if (parsedType === 2) {
            const images = await prisma.article_image.findMany({
                where: { article_id: parsedId },
                select: { path: true }
            });

            if (!images || images.length === 0) {
                return res.status(404).json({
                    status_code: 404,
                    info: 'No images found for this article',
                    data: null
                });
            }

            // Extract just the paths
            const imagePaths = images.map(img => img.path);
            
            return res.status(200).json({
                status_code: 200,
                info: 'berhasil fetch data images',
                data: { content: imagePaths }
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
