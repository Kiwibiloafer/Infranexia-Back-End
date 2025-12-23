const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { getImageAsBase64 } = require('../service/minioService');


const getAllArticle = async (req, res) => {
    try {
        const lang = req.query.lang || 'idn';
        const page = parseInt(req.query.page) || 0;
        const limit = parseInt(req.query.limit) || 10;
        const searchQuery = req.query.query || '';
        const tab = req.query.tab || 'all';
        const month = req.query.month;
        const year = req.query.year;

        // Build where clause
        const where = {
            id_status: 4, // Only get published articles
            ...(searchQuery && {
                OR: [
                    { title_idn: { contains: searchQuery, mode: 'insensitive' } },
                    { title_eng: { contains: searchQuery, mode: 'insensitive' } },
                    { summary_idn: { contains: searchQuery, mode: 'insensitive' } },
                    { summary_eng: { contains: searchQuery, mode: 'insensitive' } }
                ]
            }),
            ...(tab !== 'all' && {
                type: {
                    type_eng: tab === 'News' ? 'News' : 'Blog'
                }
            }),
            ...(month && month !== 'Semua Bulan' && {
                createAt: {
                    gte: new Date(new Date().getFullYear(), parseInt(month) - 1, 1),
                    lt: new Date(new Date().getFullYear(), parseInt(month), 1)
                }
            }),
            ...(year && year !== 'Semua Tahun' && {
                createAt: {
                    gte: new Date(parseInt(year), 0, 1),
                    lt: new Date(parseInt(year) + 1, 0, 1)
                }
            })
        };

        // Get total count for pagination
        const totalCount = await prisma.article.count({ where });

        // Get paginated articles
        const articles = await prisma.article.findMany({
            where,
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
            },
            skip: page * limit,
            take: limit
        });

        // Process articles to include base64 image data
        const formattedArticles = await Promise.all(articles.map(async (article) => {
            let base64Image = '';
            if (article.thumbnail?.path) {
                try {
                    base64Image = await getImageAsBase64(article.thumbnail.path);
                } catch (error) {
                    console.error(`Error getting image for article ${article.id}:`, error);
                }
            }

            return {
                id: article.id.toString(),
                news_title: lang.toLowerCase() === 'idn' ? article.title_idn : (article.title_eng || article.title_idn),
                news_summary: lang.toLowerCase() === 'idn' 
                    ? (article.summary_idn || '') 
                    : (article.summary_eng || article.summary_idn || ''),
                news_type: article.type 
                    ? (lang.toLowerCase() === 'idn' 
                        ? article.type.type_idn 
                        : (article.type.type_eng || article.type.type_idn)) 
                    : '',
                news_category_name: article.category?.name || '',
                news_thumbnail: base64Image, // Using base64 image data directly
                news_date: article.createAt.toISOString().split('T')[0]
            };
        }));

        res.status(200).json({
            status_code: 200,
            info: 'berhasil fetch data article',
            datacount: totalCount,
            data: formattedArticles,
            totalPages: Math.ceil(totalCount / limit),
            currentPage: page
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
                thumbnail: true,
                type: true,
                category: true,
                user_create: {
                    select: {
                        name: true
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

        const sequenceTypes = (article.id_sequence_type || '').split(',').map(Number);
        const sequenceIds = (article.id_sequence || '').split(',').map(Number);
        
        const contentPromises = sequenceIds.map(async (seqId, index) => {
            const seqType = sequenceTypes[index];
            
            try {
                if (seqType === 1) {
                    const content = await prisma.article_content.findUnique({
                        where: { id: seqId },
                        select: { 
                            id: true,
                            content_idn: true, 
                            content_eng: true 
                        }
                    });
                    
                    if (!content) return null;
                    
                    return {
                        id: content.id.toString(),
                        type: seqType.toString(),
                        content: lang === 'idn' 
                            ? (content.content_idn || content.content_eng || '') 
                            : (content.content_eng || content.content_idn || '')
                    };
                } else if (seqType === 2) {
                    const image = await prisma.article_image.findUnique({
                        where: { id: seqId },
                        select: { 
                            id: true,
                            path: true 
                        }
                    });
                    
                    if (!image) return null;
                    
                    let imageBase64 = '';
                    try {
                        imageBase64 = await getImageAsBase64(image.path);
                    } catch (error) {
                        console.error(`Error getting base64 for image ${image.path}:`, error);
                    }
                    
                    return {
                        id: image.id.toString(),
                        type: seqType.toString(),
                        content: image.path || '',
                        imagebase64: imageBase64
                    };
                }
                return null;
            } catch (error) {
                console.error(`Error fetching content for type ${seqType} id ${seqId}:`, error);
                return null;
            }
        });

        const contents = (await Promise.all(contentPromises)).filter(Boolean);

        // Get thumbnail base64
        let thumbnailBase64 = '';
        if (article.thumbnail?.path) {
            try {
                thumbnailBase64 = await getImageAsBase64(article.thumbnail.path);
            } catch (error) {
                console.error(`Error getting thumbnail for article ${article.id}:`, error);
            }
        }

        const formattedArticle = {
            id: article.id.toString(),
            title: lang === 'idn' ? article.title_idn : (article.title_eng || article.title_idn),
            summary: lang === 'idn' ? (article.summary_idn || '') : (article.summary_eng || article.summary_idn || ''),
            type: article.type ? (lang === 'idn' ? article.type.type_idn : (article.type.type_eng || article.type.type_idn)) : '',
            category: article.category?.name || '',
            thumbnail_path: article.thumbnail?.path || '',
            thumbnailbase64: thumbnailBase64,
            date: article.createAt.toISOString().split('T')[0],
            creator: article.user_create?.name || 'Unknown',
            content: contents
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



const subscribeEmail = async (req, res) => {
    try {
        const { email } = req.body;

        // Validate email
        if (!email) {
            return res.status(400).json({
                status_code: 400,
                info: 'Email is required',
                data: {}
            });
        }

        // Check if email already exists
        const existingEmail = await prisma.newsletter.findFirst({
            where: { email: email }
        });

        if (existingEmail) {
            return res.status(200).json({
                status_code: 200,
                info: 'Email already subscribed',
                data: {}
            });
        }

        // Create new subscription
        await prisma.newsletter.create({
            data: {
                email: email,
                createAt: new Date()
            }
        });

        return res.status(201).json({
            status_code: 201,
            info: 'Email berhasil dikirim',
            data: {}
        });

    } catch (error) {
        console.error('Error subscribing email:', error);
        return res.status(500).json({
            status_code: 500,
            info: 'Internal server error',
            data: {}
        });
    }
};

module.exports = {
    getAllArticle,
    getArticleById,
    getContent,
    subscribeEmail
};
