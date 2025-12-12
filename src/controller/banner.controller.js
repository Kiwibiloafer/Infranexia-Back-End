const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { getImageAsBase64 } = require('../service/minioService');

const getBanner = async (req, res) => {
    try {
        const src = { ...(req.query || {}), ...(req.body || {}) };
        const idMenu = src.id_menu || src.idMenu;
        const lang = src.lang;

        if (!idMenu || !lang) {
            return res.status(400).json({
                status_code: 400,
                info: 'idMenu and lang are required',
                data: null
            });
        }

        const banner = await prisma.banner.findFirst({
            where: {
                id_menu: parseInt(idMenu)
            },
            include: {
                menu: true,
                icon: {
                    select: {
                        path: true
                    }
                },
                background: {
                    select: {
                        path: true
                    }
                }
            }
        });

        if (!banner) {
            return res.status(404).json({
                status_code: 404,
                info: 'Banner not found for the specified menu',
                data: null
            });
        }

        // Determine which language fields to use
        const text = lang.toLowerCase() === 'idn' ? banner.text_idn : banner.text_eng;
        const iconText = lang.toLowerCase() === 'idn' ? banner.icon_text_idn : banner.icon_text_eng;

        // Get base64 encoded images
        const [bannerBase64, iconBase64] = await Promise.all([
            banner.background?.path ? getImageAsBase64(banner.background.path).catch(e => '') : '',
            banner.icon?.path ? getImageAsBase64(banner.icon.path).catch(e => '') : ''
        ]);

        const response = {
            status_code: 200,
            info: 'berhasil fetch data banner',
            data: {
                id: banner.id,
                menu: banner.menu?.menu || '',
                text: text || '',
                iconText: iconText || '',
                pathIcon: banner.icon?.path || '',
                pathBanner: banner.background?.path || '',
                base64: {
                    banner: bannerBase64,
                    icon: iconBase64
                }
            }
        };

        res.json(response);
    } catch (error) {
        console.error('Error in getBanner:', error);
        res.status(500).json({
            status_code: 500,
            info: 'Internal server error',
            data: null
        });
    }
};

module.exports = {
    getBanner
};