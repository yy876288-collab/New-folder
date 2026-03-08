const CROP_THRESHOLDS = {
    TOMATO: { minPH: 6.0, maxPH: 7.0, keyNutrient: 'K', demandThreshold: 200 },
    WHEAT: { minPH: 6.0, maxPH: 7.5, keyNutrient: 'N', demandThreshold: 30 },
    RICE: { minPH: 5.0, maxPH: 6.5, keyNutrient: 'P', demandThreshold: 25 },
    MAIZE: { minPH: 5.8, maxPH: 7.0, keyNutrient: 'N', demandThreshold: 35 },
};

const UNIVERSAL_THRESHOLDS = {
    N: { min: 20, name: 'Nitrogen (N)', action: 'Apply Urea Fertilizer' },
    P: { min: 15, name: 'Phosphorus (P)', action: 'Apply DAP (Diammonium Phosphate)' },
    K: { min: 150, name: 'Potassium (K)', action: 'Apply MOP (Muriate of Potash)' },
};

function analyzeSoil(data) {
    const { soil_id, target_crop, nitrogen, phosphorus, potassium, ph_level } = data;
    const n = parseFloat(nitrogen);
    const p = parseFloat(phosphorus);
    const k = parseFloat(potassium);
    const ph = parseFloat(ph_level);
    const cropName = target_crop.toUpperCase().trim();

    let score = 100;
    let deficiencies = [];
    let actions = [];
    
    // Check Universal Deficiencies
    if (n < UNIVERSAL_THRESHOLDS.N.min) {
        score -= 15;
        deficiencies.push(UNIVERSAL_THRESHOLDS.N.name);
        actions.push(UNIVERSAL_THRESHOLDS.N.action);
    }
    if (p < UNIVERSAL_THRESHOLDS.P.min) {
        score -= 15;
        deficiencies.push(UNIVERSAL_THRESHOLDS.P.name);
        actions.push(UNIVERSAL_THRESHOLDS.P.action);
    }
    if (k < UNIVERSAL_THRESHOLDS.K.min) {
        score -= 15;
        deficiencies.push(UNIVERSAL_THRESHOLDS.K.name);
        actions.push(UNIVERSAL_THRESHOLDS.K.action);
    }

    const cropRules = CROP_THRESHOLDS[cropName];
    if (cropRules) {
        // pH Penalty
        if (ph < cropRules.minPH || ph > cropRules.maxPH) {
            score -= 20;
            actions.push(`Adjust pH to ideal range (${cropRules.minPH}-${cropRules.maxPH}) for ${cropName}.`);
        }

        // Critical Crop Penalty
        let keyVal = 0;
        if (cropRules.keyNutrient === 'N') keyVal = n;
        if (cropRules.keyNutrient === 'P') keyVal = p;
        if (cropRules.keyNutrient === 'K') keyVal = k;

        if (keyVal < cropRules.demandThreshold) {
            score -= 10;
            if (!deficiencies.includes(UNIVERSAL_THRESHOLDS[cropRules.keyNutrient].name)) {
                 deficiencies.push(`${UNIVERSAL_THRESHOLDS[cropRules.keyNutrient].name} (High Demand)`);
            }
        }
    } else {
        actions.push(`Warning: Calibration for ${cropName} not found. Ensure crop name is valid.`);
    }

    // Determine Overall Health
    let health = "Optimal";
    if (score < 50) health = "Critical";
    else if (score < 80) health = "Deficient";

    // Format Fertilizer Plan
    let fertilizerPlan = actions.length > 0 ? actions.join(' | ') : 'No fertilizers needed immediately.';

    // Generate AI explanation (Simulated LLM)
    let aiExplanation = '';
    if (deficiencies.length === 0 && score >= 80) {
        aiExplanation = `Your soil is in great condition for ${cropName}! The nutrient levels are perfectly balanced, and the pH is in the sweet spot. Keep up the good work!`;
    } else {
        aiExplanation = `To grow healthy ${cropName}, we need to address a few issues. `;
        if (deficiencies.includes('Nitrogen (N)') || deficiencies.includes('Nitrogen (N) (High Demand)')) {
            aiExplanation += `Nitrogen is crucial for green leafy growth. Applying Urea will give your plants the boost they need. `;
        }
        if (deficiencies.includes('Phosphorus (P)') || deficiencies.includes('Phosphorus (P) (High Demand)')) {
            aiExplanation += `Phosphorus helps develop strong roots and flowers. Adding DAP will ensure a solid foundation. `;
        }
        if (deficiencies.includes('Potassium (K)') || deficiencies.includes('Potassium (K) (High Demand)')) {
            aiExplanation += `Potassium is key for overall plant health and disease resistance. MOP will help your crop thrive. `;
        }
        if (cropRules && (ph < cropRules.minPH || ph > cropRules.maxPH)) {
            aiExplanation += `Also, your soil's pH is currently ${ph}, but ${cropName} prefers ${cropRules.minPH}-${cropRules.maxPH}. Adjusting this will help the roots absorb these nutrients better!`;
        }
    }

    return {
        soil_id: soil_id,
        target_crop: cropName,
        health_metrics: {
            overall_health: health,
            critical_deficiencies: deficiencies
        },
        recommendation: {
            fertilizer_plan: fertilizerPlan,
            suitability_score: score > 0 ? score : 0
        },
        ai_explanation: aiExplanation.trim()
    };
}

module.exports = { analyzeSoil };
