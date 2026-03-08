const { analyzeSoil } = require('./logicEngine');

const testCases = [
    { soil_id: 'SOIL_001', target_crop: 'TOMATO', nitrogen: 25, phosphorus: 20, potassium: 180, ph_level: 6.5 },
    { soil_id: 'SOIL_002', target_crop: 'WHEAT', nitrogen: 12, phosphorus: 18, potassium: 160, ph_level: 6.2 }
];

console.log("--- RUNNING LOGIC ENGINE TESTS ---");
testCases.forEach(testCase => {
    const result = analyzeSoil(testCase);
    console.log(`\nResults for ${testCase.soil_id} (${testCase.target_crop}):`);
    console.log(JSON.stringify(result, null, 2));
});
