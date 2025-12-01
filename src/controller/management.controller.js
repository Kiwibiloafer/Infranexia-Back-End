const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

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

        // Format the response
        const formattedData = managementData.map(item => ({
            id: item.id.toString(),
            name: item.name,
            title: lang.toLowerCase() === 'idn' ? (item.title_idn || '') : (item.title_eng || item.title_idn || ''),
            position: item.position.toString(),
            path: item.image?.path || ''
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