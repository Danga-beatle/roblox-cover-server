const express = require('express');
const Jimp = require('jimp');
const app = express();

app.get('/cover', async (req, res) => {
    const artist = req.query.artist || '';
    const track = req.query.track || '';
    const forceCensor = req.query.censor === 'true';

    try {
        const query = encodeURIComponent(`${artist} ${track}`);
        const apiDomain = 'itunes.apple' + '.com';
        const searchRes = await fetch(`https://${apiDomain}/search?term=${query}&entity=song&limit=1`);
        const searchData = await searchRes.json();

        if (!searchData.results || searchData.results.length === 0) {
            return res.json({ success: false });
        }

        const item = searchData.results[0];
        // Automatyczna cenzura jeśli utwór ma oznaczenie Explicit (18+) lub został zablokowany w Robloxie
        const isExplicit = item.trackExplicitness === 'explicit' || item.collectionExplicitness === 'explicit';
        const shouldPixelate = forceCensor || isExplicit;
        const gridSize = shouldPixelate ? 5 : 20;

        const artworkUrl = item.artworkUrl100;
        const image = await Jimp.read(artworkUrl);
        image.resize(gridSize, gridSize);

        const pixels = [];
        for (let y = 0; y < gridSize; y++) {
            for (let x = 0; x < gridSize; x++) {
                const hex = image.getPixelColor(x, y);
                const rgba = Jimp.intToRGBA(hex);
                pixels.push([rgba.r, rgba.g, rgba.b]);
            }
        }

        res.json({ success: true, size: gridSize, pixels: pixels });
    } catch (err) {
        res.json({ success: false, error: err.message });
    }
});

app.listen(process.env.PORT || 3000, () => console.log('Server ready'));
