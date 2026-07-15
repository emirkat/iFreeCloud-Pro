const fs = require('fs');
const path = require('path');

// Simple PNG generator for placeholders
// Creates minimal valid PNG files

function createPNG(width, height, r, g, b) {
    const deflater = require('zlib').deflateSync;
    
    // PNG signature
    const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    
    // IHDR chunk
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(width, 0);
    ihdr.writeUInt32BE(height, 4);
    ihdr[8] = 8; // bit depth
    ihdr[9] = 2; // color type: RGB
    ihdr[10] = 0; // compression
    ihdr[11] = 0; // filter
    ihdr[12] = 0; // interlace
    const ihdrChunk = createChunk('IHDR', ihdr);
    
    // IDAT chunk (image data)
    const rawData = [];
    for (let y = 0; y < height; y++) {
        rawData.push(0); // filter byte
        for (let x = 0; x < width; x++) {
            rawData.push(r, g, b);
        }
    }
    const compressed = deflater(Buffer.from(rawData));
    const idatChunk = createChunk('IDAT', compressed);
    
    // IEND chunk
    const iendChunk = createChunk('IEND', Buffer.alloc(0));
    
    return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

function createChunk(type, data) {
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length, 0);
    
    const typeBuffer = Buffer.from(type, 'ascii');
    const chunkData = Buffer.concat([typeBuffer, data]);
    
    // CRC32
    const crc = crc32(chunkData);
    const crcBuffer = Buffer.alloc(4);
    crcBuffer.writeUInt32BE(crc, 0);
    
    return Buffer.concat([length, chunkData, crcBuffer]);
}

function crc32(data) {
    let crc = 0xFFFFFFFF;
    const table = [];
    for (let i = 0; i < 256; i++) {
        let c = i;
        for (let j = 0; j < 8; j++) {
            c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
        }
        table[i] = c;
    }
    for (let i = 0; i < data.length; i++) {
        crc = table[(crc ^ data[i]) & 0xFF] ^ (crc >>> 8);
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
}

const screenshotsDir = path.join(__dirname, 'screenshots');
if (!fs.existsSync(screenshotsDir)) {
    fs.mkdirSync(screenshotsDir, { recursive: true });
}

const screenshots = [
    { name: '01_main.png', color: [45, 55, 72] },
    { name: '02_check.png', color: [52, 73, 94] },
    { name: '03_result.png', color: [44, 62, 80] },
    { name: '04_profile.png', color: [39, 174, 96] },
    { name: '05_tariffs.png', color: [142, 68, 173] },
    { name: '06_history.png', color: [52, 152, 219] },
    { name: '07_statistics.png', color: [230, 126, 34] },
    { name: '08_faq.png', color: [149, 165, 166] }
];

screenshots.forEach(shot => {
    const png = createPNG(1280, 800, ...shot.color);
    fs.writeFileSync(path.join(screenshotsDir, shot.name), png);
    console.log(`Created: ${shot.name}`);
});

console.log('\nAll screenshots generated successfully!');