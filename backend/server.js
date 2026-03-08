const express = require('express');
const cors = require('cors');
const multer = require('multer');
const csv = require('csv-parser');
const fs = require('fs');
const path = require('path');
const { analyzeSoil } = require('./logicEngine');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Setup Multer for memory storage (file upload)
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// Health check
app.get('/', (req, res) => {
    res.json({ message: 'AgriPulse API is running' });
});

app.post('/api/analyze', upload.single('soil_file'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'Please upload a valid .csv file' });
    }

    if (!req.body.target_crop) {
        return res.status(400).json({ error: 'Please specify a target_crop' });
    }

    const targetCrop = req.body.target_crop.toUpperCase();

    // Parse the CSV from buffer
    const results = [];
    const bufferStream = require('stream').Readable.from(req.file.buffer);

    bufferStream
        .pipe(csv())
        .on('data', (data) => {
            // Include target crop in the row data
            results.push({ ...data, target_crop: targetCrop });
        })
        .on('end', () => {
            if (results.length === 0) {
                return res.status(400).json({ error: 'CSV file is empty or invalid format.' });
            }

            try {
                // Process EVERY row in the CSV
                const analysisResults = results.map(row => analyzeSoil(row));

                // Return an array of objects
                res.json({
                    is_batch: analysisResults.length > 1,
                    data: analysisResults
                });
            } catch (error) {
                console.error("Analysis Error:", error);
                res.status(500).json({ error: 'Failed to analyze soil data.' });
            }
        });
});

app.listen(PORT, () => {
    console.log(`Server is perfectly running on http://localhost:${PORT}`);
});
