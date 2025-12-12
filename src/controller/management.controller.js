const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { getImageAsBase64 } = require('../service/minioService');

const getManagement = async (req, res) => {
    try {
        const src = { ...(req.query || {}), ...(req.body || {}) };
        const lang = src.lang || 'idn';

        const managementData = await prisma.management.findMany({
            include: {
                image: {
                    select: {
                        path: true
                    }
                }
            },
            orderBy: {
                position: 'asc' // Order by position in ascending order
            }
        });

        // Format the response with base64 images
        const formattedData = await Promise.all(managementData.map(async (item) => {
            let base64Image = '';
            if (item.image?.path) {
                try {
                    base64Image = await getImageAsBase64(item.image.path);
                } catch (error) {
                    console.error(`Error fetching image for management ${item.id}:`, error.message);
                }
            }
            
            return {
                id: item.id.toString(),
                name: item.name,
                title: lang.toLowerCase() === 'idn' ? (item.title_idn || '') : (item.title_eng || item.title_idn || ''),
                position: item.position.toString(),
                description: lang.toLowerCase() === 'idn' ? (item.description_idn || '') : (item.description_eng || item.description_idn || ''),
                path: item.image?.path || '',
                base64_image: base64Image
            };
        }));

        res.status(200).json({
            status_code: 200,
            info: 'berhasil fetch data management',
            data: formattedData
        });

    } catch (error) {
        console.error('Error in getManagement:', error);
        res.status(500).json({
            status_code: 500,
            info: 'Internal server error',
            data: null
        });
    }
};

module.exports = {
    getManagement
};