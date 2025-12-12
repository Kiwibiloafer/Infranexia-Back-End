const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { getImageAsBase64 } = require('../service/minioService');

const getSolution = async (req, res, next) => {
  try {
    // Get language from query or body, default to 'idn'
    let lang = req.query.lang || 'idn';
    // Set field names based on language
    const isEnglish = lang === 'eng';
    const descriptionField = isEnglish ? 'description_eng' : 'description_idn';
    const descriptionFieldExcellence = isEnglish ? 'description' : 'deskripsi';
    const featureField = isEnglish ? 'feature' : 'fitur';
    const titleField = isEnglish ? 'title' : 'judul';
    
    // Fetch all solutions with their relations
    const solutions = await prisma.our_solution.findMany({
      include: {
        thumbnail: true,
        logo: true,
      },
      orderBy: {
        position: 'asc',
      },
    });

    // Process each solution
    const formattedSolutions = await Promise.all(solutions.map(async (solution) => {
      // Create base solution object with proper language handling
      const formattedSolution = {
        id: solution.id,
        highlight: solution.highlight ? '1' : '0',
        position: solution.position.toString(),
        // Use the appropriate language field based on the request
        description: solution[descriptionField] || 
                    (isEnglish ? solution.description_idn : solution.description_eng) || 
                    '',
        logo_image: solution.logo?.path ? await getImageAsBase64(solution.logo.path).catch(err => {
          console.error('Error getting logo image:', err);
          return '';
        }) : ''
      };
      
      console.log('Solution description:', { 
        requestedField: descriptionField, 
        value: solution[descriptionField],
        allFields: solution 
      }); // Debug log

      // Process excellence items for all solution types
      if (solution.id_list_excellence) {
        const excellenceIds = solution.id_list_excellence.split(',').map(id => parseInt(id.trim()));
        const excellences = await prisma.our_list_excellence.findMany({
          where: { id: { in: excellenceIds } },
        });
        
        formattedSolution.list_excellence = excellences.map(excellence => {
          const desc = excellence[descriptionFieldExcellence] || 
                      (isEnglish ? excellence.deskripsi : excellence.description) || 
                      '';
          return {
            id: excellence.id,
            description: desc
          };
        });
      } else {
        formattedSolution.list_excellence = [];
      }

      // Process card features for all solution types
      if (solution.id_card_feature) {
        const cardFeatureIds = solution.id_card_feature.split(',').map(id => parseInt(id.trim()));
        const cardFeatures = await prisma.our_card_feature.findMany({
          where: { id: { in: cardFeatureIds } },
        });

        formattedSolution.Card = await Promise.all(cardFeatures.map(async (card) => {
          // Log the card data to debug
          console.log('Card data:', { 
            id: card.id, 
            feature: card[featureField], 
            title: card[titleField],
            allFields: card
          });
          
          const formattedCard = {
            id: card.id,
            // Use the appropriate language field based on the request
            feature: card[featureField] || 
                    (isEnglish ? card.fitur : card.feature) || 
                    '',
            // Use the appropriate language field based on the request
            title: card[titleField] || 
                  (isEnglish ? card.judul : card.title) || 
                  '',
            list_feature: []
          };

          // Get list features for this card
          if (card.id_list_feature) {
            const listFeatureIds = card.id_list_feature.split(',').map(id => parseInt(id.trim()));
            const listFeatures = await prisma.our_list_feature.findMany({
              where: { id: { in: listFeatureIds } },
              include: {
                icon: true
              }
            });

            formattedCard.list_feature = listFeatures.map(feature => ({
              id: feature.id,
              // Use the appropriate language field based on the request
              feature: feature[featureField] || 
                      (isEnglish ? feature.fitur : feature.feature) || 
                      '',
              icon: feature.id_icon_feature || 0
            }));
          }
          
          return formattedCard;
        }));
      } else {
        formattedSolution.Card = [];
      }
      
      return formattedSolution;
    }));

    res.status(200).json({
      status_code: 200,
      info: 'berhasil fetch data Our Solution',
      data: formattedSolutions
    });
  } catch (err) {
    console.error('Error in getSolution:', err);
    if (typeof next === 'function') return next(err);
    res.status(500).json({ 
      status_code: 500, 
      info: 'Internal server error',
      error: err.message 
    });
  }
};


const getSolutionHighlight = async (req, res, next) => {
  try {
    // Get language from query or body, default to 'idn'
    let lang = req.query.lang;
    // Set field names based on language
    const isEnglish = lang === 'eng';
    const descriptionField = isEnglish ? 'description_eng' : 'description_idn';
    
    // Fetch all solutions that are highlighted with their relations
    const solutions = await prisma.our_solution.findMany({
      where: { highlight: true },
      include: {
        thumbnail: true,
        logo_highlight: true
      },
      orderBy: { position: 'asc' }
    });

    // Process each solution with simplified response (like type 2)
    const formattedSolutions = await Promise.all(solutions.map(async (solution) => {
      const [logoImage, thumbnailImage] = await Promise.all([
        solution.logo_highlight?.path ? getImageAsBase64(solution.logo_highlight.path).catch(err => {
          console.error('Error getting logo image:', err);
          return '';
        }) : '',
        solution.thumbnail?.path ? getImageAsBase64(solution.thumbnail.path).catch(err => {
          console.error('Error getting thumbnail image:', err);
          return '';
        }) : ''
      ]);

      return {
        id: solution.id,
        highlight: '1', // Karena sudah difilter yang highlight: true
        position: solution.position.toString(),
        description: solution[descriptionField] || 
                    (isEnglish ? solution.description_idn : solution.description_eng) || 
                    '',
        logo_image: logoImage,
        thumbnail_image: thumbnailImage
      };
    }));

    res.status(200).json({
      status_code: 200,
      info: 'Berhasil fetch data solusi yang di-highlight',
      data: formattedSolutions
    });
  } catch (err) {
    console.error('Error in getSolutionHighlight:', err);
    if (typeof next === 'function') return next(err);
    res.status(500).json({ 
      status_code: 500, 
      info: 'Internal server error',
      error: err.message 
    });
  }
};

module.exports = { getSolution, getSolutionHighlight };

  