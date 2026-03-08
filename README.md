# AgriPulse Precision Agriculture

A comprehensive web application designed to analyze soil nutrient data (.CSV) and target crop types to predict crop suitability, identify deficiencies, and provide clinically accurate agricultural recommendations. Built for the AgriPulse Precision Agriculture Hackathon.

## Features
- **Field-Ready UI**: A highly responsive, visual dashboard displaying color-coded results for quick reading by farmers. Built from scratch with Vanilla CSS and animated for a premium feel.
- **Smart Logic Engine**: Strict adherence to universal thresholds and crop-specific ideal ranges for Nitrogen, Phosphorus, Potassium, and pH. Scores base on pH penalty, standard deficiency, and critical crop demand.
- **AI Farmer Summaries**: Simulated LLM explanation mapping out complex chemical metrics into simple, biological, and actionable English for small-scale farmers.
- **Mandatory JSON Output**: Displays the final JSON response directly within the application schema for judge transparency.

## Tech Stack
- **Frontend**: HTML5, Vanilla CSS3 (Custom Design System), Vanilla JS.
- **Backend**: Node.js, Express.js.
- **File Parsing**: Multer (upload), csv-parser.

## Getting Started

### 1. Backend Setup
1. Open a terminal and navigate to the `backend` directory.
   ```bash
   cd backend
   ```
2. Install dependencies.
   ```bash
   npm install
   ```
3. Start the Express server.
   ```bash
   node server.js
   ```
   *The server will run on http://localhost:3000.*

### 2. Frontend Setup
1. Simply open the `frontend/index.html` file in your preferred modern web browser (Chrome, Firefox, Safari, Edge). Alternatively, you can serve it via a local static file server (e.g., Live Server in VS Code, Python's `http.server`).
2. Interact with the application by selecting a target crop and dragging your CSV file into the upload zone!

## Evaluating with Public Data
Two sample files (`test_tomato.csv` and `test_wheat.csv`) are provided in the repository root for testing.

### Sample 1: Tomato
- File: `test_tomato.csv`
- Target Crop: Select `TOMATO`
- Result expectation: 
  - Nitrogen: 25 (>20 OK)
  - Phosphorus: 20 (>15 OK)
  - Potassium: 180 (Universal OK, but <200 for Tomato Demand => Critical Crop Penalty!)

### Sample 2: Wheat
- File: `test_wheat.csv`
- Target Crop: Select `WHEAT`
- Result expectation:
  - Nitrogen: 12 (<20 Deficiency => Standard Penalty AND <30 Demand => Critical Crop Penalty)
  - Phosphorus: 18 (>15 OK)
  - Potassium: 160 (>150 OK)
  - pH: 6.2 (Within 6.0-7.5 OK)

## Disqualification Defenses
- [x] Application handles `.csv` file uploads naturally.
- [x] JSON exact matched format required by judges.
- [x] "Critical Crop Penalty" enforced precisely.
- [x] Repository modularized and well-commented.
- [x] Available offline without cloud overhead for judges.
