const { Client } = require('minio');
const stream = require('stream');

// Initialize MinIO client
const minioClient = new Client({
    endPoint: process.env.MINIO_ENDPOINT || 'localhost',
    port: parseInt(process.env.MINIO_PORT) || 9000,
    useSSL: process.env.MINIO_USE_SSL === 'true',
    accessKey: process.env.MINIO_ACCESS_KEY || 'minioadmin',
    secretKey: process.env.MINIO_SECRET_KEY || 'minioadmin',
});

const BUCKET_NAME = process.env.MINIO_BUCKET || 'infranexia';

/**
 * Get an image from MinIO and return it as a base64 string
 * @param {string} filePath - The path to the file in the MinIO bucket
 * @returns {Promise<string>} - Base64 encoded string of the image
 */
async function getImageAsBase64(filePath) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        
        minioClient.getObject(BUCKET_NAME, filePath, (err, dataStream) => {
            if (err) {
                return reject(new Error(`Error getting object: ${err.message}`));
            }

            dataStream.on('data', (chunk) => {
                chunks.push(chunk);
            });

            dataStream.on('end', () => {
                const fileBuffer = Buffer.concat(chunks);
                const base64String = fileBuffer.toString('base64');
                
                // Determine the MIME type based on file extension
                let mimeType = 'image/jpeg'; // default
                const extension = filePath.split('.').pop().toLowerCase();
                if (['png', 'gif', 'webp', 'svg'].includes(extension)) {
                    mimeType = `image/${extension}`;
                } else if (extension === 'jpg' || extension === 'jpeg') {
                    mimeType = 'image/jpeg';
                }
                
                // Return as data URL
                resolve(`data:${mimeType};base64,${base64String}`);
            });

            dataStream.on('error', (err) => {
                reject(new Error(`Error reading file stream: ${err.message}`));
            });
        });
    });
}

module.exports = {
    getImageAsBase64
};