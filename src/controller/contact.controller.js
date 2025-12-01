const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const contactUs = async (req, res) => {
    try {
        const { name, email, company, message, idTopic } = req.body;

        // Validate required fields
        if (!name || !email || !message) {
            return res.status(400).json({
                status_code: 400,
                info: 'Name, email, and message are required',
                data: null
            });
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({
                status_code: 400,
                info: 'Invalid email format',
                data: null
            });
        }

        // Create contact record
        await prisma.contact_us.create({
            data: {
                name,
                email,
                company_name: company,
                messages: message,
                datetime: new Date(),
                id_topic: idTopic ? parseInt(idTopic) : null
            }
        });

        res.status(201).json({
            status_code: 201,
            info: 'Pesan berhasil dikirim',
            data: null
        });

    } catch (error) {
        console.error('Error in contactUs:', error);
        res.status(500).json({
            status_code: 500,
            info: 'Internal server error',
            data: null
        });
    }
};

const getTopic = async (req, res) => {
    try {
        const src = { ...(req.query || {}), ...(req.body || {}) };
        const lang = (src.lang || 'idn').toLowerCase();

        const topics = await prisma.contact_topic.findMany({
            select: {
                id: true,
                topic_idn: true,
                topic_eng: true
            },
            orderBy: {
                id: 'asc'
            }
        });

        // Transform the data to match the required format
        const formattedTopics = topics.map(topic => ({
            id: topic.id.toString(),
            topic: lang === 'idn' ? topic.topic_idn : (topic.topic_eng || topic.topic_idn)
        }));

        res.status(200).json({
            status_code: 200,
            info: 'Successfully retrieved topics',
            data: formattedTopics
        });

    } catch (error) {
        console.error('Error in getTopic:', error);
        res.status(500).json({
            status_code: 500,
            info: 'Internal server error',
            data: null
        });
    }
};

module.exports = {
    contactUs,
    getTopic
};
