document.addEventListener('DOMContentLoaded', () => {
    const uploadForm = document.getElementById('uploadForm');
    const analyzeBtn = document.getElementById('analyzeBtn');
    const loading = document.getElementById('loading');
    const errorMsg = document.getElementById('errorMsg');
    const resultsSection = document.getElementById('resultsSection');

    // Elements for output injection
    const soilIdDisplay = document.getElementById('soilIdDisplay');
    const scoreValue = document.getElementById('scoreValue');
    const scoreCircle = document.getElementById('scoreCircle');
    const healthBadge = document.getElementById('healthBadge');
    const deficienciesList = document.getElementById('deficienciesList');
    const fertilizerPlan = document.getElementById('fertilizerPlan');
    const aiExplanation = document.getElementById('aiExplanation');
    const jsonOutput = document.getElementById('jsonOutput');
    const printBtn = document.getElementById('printBtn');

    // Drag and Drop styling
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('csvFile');
    const uploadText = dropZone.querySelector('.upload-placeholder span');

    // Initialize History on load
    renderHistory();

    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => dropZone.classList.add('dragover'), false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => dropZone.classList.remove('dragover'), false);
    });

    dropZone.addEventListener('drop', handleDrop, false);

    function handleDrop(e) {
        const dt = e.dataTransfer;
        const files = dt.files;
        fileInput.files = files;
        updateFileName();
    }

    fileInput.addEventListener('change', updateFileName);

    function updateFileName() {
        if (fileInput.files.length > 0) {
            uploadText.textContent = fileInput.files[0].name;
        } else {
            uploadText.textContent = 'Drag & drop or click to upload CSV';
        }
    }

    // Print functionality
    printBtn.addEventListener('click', () => {
        window.print();
    });

    // Form Submission
    uploadForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        // Reset states
        errorMsg.classList.add('hidden');
        resultsSection.classList.add('hidden');
        resultsSection.classList.remove('fade-in');
        loading.classList.remove('hidden');
        analyzeBtn.disabled = true;

        const file = fileInput.files[0];
        const targetCrop = document.getElementById('targetCrop').value;

        // Peak into the CSV locally for Charting without modifying our Schema
        const reader = new FileReader();
        reader.onload = async (event) => {
            try {
                const csvData = event.target.result;
                const lines = csvData.split('\n').filter(line => line.trim().length > 0);
                if (lines.length > 1) {
                    const headers = lines[0].split(',');
                    const values = lines[1].split(',');

                    const nIdx = headers.findIndex(h => h.trim().toLowerCase().includes('nitrogen'));
                    const pIdx = headers.findIndex(h => h.trim().toLowerCase().includes('phosphorus'));
                    const kIdx = headers.findIndex(h => h.trim().toLowerCase().includes('potassium'));

                    window.currentNutrientData = {
                        n: parseFloat(values[nIdx] || 0),
                        p: parseFloat(values[pIdx] || 0),
                        k: parseFloat(values[kIdx] || 0),
                    };
                }

                // Call the API
                const formData = new FormData();
                formData.append('target_crop', targetCrop);
                formData.append('soil_file', file);

                await new Promise(r => setTimeout(r, 600)); // polish delay

                const response = await fetch('http://localhost:3000/api/analyze', {
                    method: 'POST',
                    body: formData
                });

                const responseData = await response.json();

                if (!response.ok) {
                    throw new Error(responseData.error || 'Failed to analyze data');
                }

                // The backend now returns { is_batch: boolean, data: array }
                const mainResult = responseData.data[0];

                renderDashboard(mainResult);

                // If it's a batch, save ALL to history.
                responseData.data.forEach(item => saveHistory(item));

                // Provide the FULL JSON schema array to the judges view
                jsonOutput.textContent = JSON.stringify(responseData.data, null, 2);

            } catch (error) {
                console.error('Error:', error);
                errorMsg.textContent = error.message;
                errorMsg.classList.remove('hidden');
            } finally {
                loading.classList.add('hidden');
                analyzeBtn.disabled = false;
            }
        };

        reader.onerror = () => {
            errorMsg.textContent = "Failed to read file.";
            errorMsg.classList.remove('hidden');
            loading.classList.add('hidden');
            analyzeBtn.disabled = false;
        };

        reader.readAsText(file);
    });

    function renderDashboard(data) {
        // Header
        soilIdDisplay.textContent = `${data.soil_id} | Target: ${data.target_crop}`;

        // Score logic
        const score = data.recommendation.suitability_score;
        scoreValue.textContent = `${score}%`;

        // Dynamic circular colors based on health
        const health = data.health_metrics.overall_health;
        healthBadge.textContent = health;

        // Determine colors
        let colorHex = 'var(--status-optimal)';
        let chartColor = '#10b981'; // green

        if (health === 'Deficient') {
            colorHex = 'var(--status-deficient)';
            healthBadge.className = 'health-badge status-deficient';
            chartColor = '#f59e0b'; // yellow/orange
        } else if (health === 'Critical') {
            colorHex = 'var(--status-critical)';
            healthBadge.className = 'health-badge status-critical';
            chartColor = '#ef4444'; // red
        } else {
            healthBadge.className = 'health-badge status-optimal';
            chartColor = '#10b981'; // green
        }
        scoreCircle.style.borderColor = colorHex;
        scoreValue.style.color = colorHex;

        // Deficiencies
        deficienciesList.innerHTML = '';
        const deficiencies = data.health_metrics.critical_deficiencies;
        if (deficiencies.length === 0) {
            const li = document.createElement('li');
            li.textContent = "None. Soil is balanced.";
            li.style.color = "var(--text-muted)";
            deficienciesList.appendChild(li);
        } else {
            deficiencies.forEach(def => {
                const li = document.createElement('li');
                li.textContent = def;
                deficienciesList.appendChild(li);
            });
        }

        // Action Plan
        fertilizerPlan.textContent = data.recommendation.fertilizer_plan;

        // AI Explanation
        aiExplanation.textContent = data.ai_explanation;

        // Render Chart
        renderChart(chartColor);

        // Show dashboard with animation
        resultsSection.classList.remove('hidden');
        resultsSection.classList.add('fade-in');
    }

    function renderChart(chartColor) {
        if (window.nutrientChartInstance) {
            window.nutrientChartInstance.destroy();
        }

        const n = window.currentNutrientData ? window.currentNutrientData.n : 0;
        const p = window.currentNutrientData ? window.currentNutrientData.p : 0;
        const k = window.currentNutrientData ? window.currentNutrientData.k : 0;

        const ctx = document.getElementById('nutrientChart').getContext('2d');
        window.nutrientChartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['Nitrogen (N)', 'Phosphorus (P)', 'Potassium (K)'],
                datasets: [
                    {
                        label: 'Current Soil Levels',
                        data: [n, p, k],
                        backgroundColor: chartColor,
                        borderRadius: 4
                    },
                    {
                        label: 'Universal Minimum Thresholds',
                        data: [20, 15, 150],
                        backgroundColor: '#cbd5e1', // muted gray
                        borderRadius: 4
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: { beginAtZero: true }
                },
                plugins: {
                    legend: { position: 'bottom' }
                }
            }
        });
    }

    function saveHistory(data) {
        let history = JSON.parse(localStorage.getItem('agripulse_history') || '[]');
        history.unshift({
            id: data.soil_id,
            crop: data.target_crop,
            score: data.recommendation.suitability_score,
            date: new Date().toLocaleTimeString() + ', ' + new Date().toLocaleDateString()
        });
        if (history.length > 5) history.pop(); // Keep last 5
        localStorage.setItem('agripulse_history', JSON.stringify(history));
        renderHistory();
    }

    function renderHistory() {
        let history = JSON.parse(localStorage.getItem('agripulse_history') || '[]');
        const historySection = document.getElementById('historySection');
        const historyList = document.getElementById('historyList');

        if (history.length === 0) {
            historySection.classList.add('hidden');
            return;
        }

        historySection.classList.remove('hidden');
        historyList.innerHTML = '';

        history.forEach(item => {
            const li = document.createElement('li');
            li.className = 'history-item';

            // Format score color
            let bgColor = '#e5e7eb';
            let color = '#374151';
            let healthText = 'Optimal';
            if (item.score < 50) { bgColor = '#fecaca'; color = '#b91c1c'; healthText = 'Critical'; }
            else if (item.score < 80) { bgColor = '#fef08a'; color = '#a16207'; healthText = 'Deficient'; }
            else { bgColor = '#bbf7d0'; color = '#15803d'; }

            li.innerHTML = `
                <div>
                    <div class="history-title">${item.id}</div>
                    <div style="font-size:0.8rem; color:var(--text-muted)">${item.crop} • ${item.date}</div>
                </div>
                <div class="history-score" style="background:${bgColor}; color:${color}" title="${healthText}">${item.score}%</div>
            `;
            historyList.appendChild(li);
        });
    }
});
