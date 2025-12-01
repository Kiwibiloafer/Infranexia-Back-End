const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Get all provinces
const getProvinces = async (req, res) => {
    try {
        const provinces = await prisma.coverage_province.findMany({
            select: {
                id: true,
                province: true
            },
            orderBy: {
                province: 'asc'
            }
        });

        res.status(200).json({
            status_code: 200,
            info: 'berhasil fetch data provinsi',
            data: provinces.map(prov => ({
                id: prov.id.toString(),
                province: prov.province
            }))
        });

    } catch (error) {
        console.error('Error in getProvinces:', error);
        res.status(500).json({
            status_code: 500,
            info: 'Internal server error',
            data: null
        });
    }
};

// Get cities by province ID
const getCities = async (req, res) => {
    try {
        const src = { ...(req.query || {}), ...(req.body || {}) };
        const province = src.province;

        if (!province) {
            return res.status(400).json({
                status_code: 400,
                info: 'Province ID is required',
                data: null
            });
        }

        const cities = await prisma.coverage_area.findMany({
            where: {
                id_province: parseInt(province),
                status: 'active'
            },
            select: {
                id: true,
                city: true
            },
            orderBy: {
                city: 'asc'
            }
        });

        res.status(200).json({
            status_code: 200,
            info: 'berhasil fetch data kota',
            data: cities.map(city => ({
                id: city.id.toString(),
                city: city.city
            }))
        });

    } catch (error) {
        console.error('Error in getCities:', error);
        res.status(500).json({
            status_code: 500,
            info: 'Internal server error',
            data: null
        });
    }
};

// Check if a city has coverage
const checkCoverage = async (req, res) => {
    try {
        const src = { ...(req.query || {}), ...(req.body || {}) };
        const city = src.city;

        if (!city) {
            return res.status(400).json({
                status_code: 400,
                info: 'City ID is required',
                data: null
            });
        }

        const coverage = await prisma.coverage_area.findFirst({
            where: {
                id: parseInt(city),
                status: 'active'
            },
            select: {
                id: true
            }
        });

        res.status(200).json({
            status_code: 200,
            info: 'Status cakupan berhasil diperoleh',
            data: coverage ? "True" : "False"
        });

    } catch (error) {
        console.error('Error in checkCoverage:', error);
        res.status(500).json({
            status_code: 500,
            info: 'Internal server error',
            data: null
        });
    }
};

module.exports = {
    getProvinces,
    getCities,
    checkCoverage
};

