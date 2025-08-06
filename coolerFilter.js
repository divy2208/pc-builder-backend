// coolerFilter.js
const proportion = require('./proportion.json');
const coolerData = require('./cooler_db.json');

function toTitleCase(str) {
    return str.replace(/\w\S*/g, txt => txt[0].toUpperCase() + txt.substring(1).toLowerCase());
}

function getTopCooler(useCase, budget) {
    console.log(`\n=== COOLER FILTER STAGE ===`);

    const formattedUseCase = toTitleCase(useCase);
    const proportionFlex = 5; // Adjustable percentage
    const coolerProportion = proportion[formattedUseCase]?.Cooler || 0;

    const coolerBudget = (budget * coolerProportion);
    const maxCoolerBudget = coolerBudget + (coolerBudget * proportionFlex) / 100;

    console.log(`Cooler Budget: ₹${coolerBudget.toFixed(0)} (+₹${((coolerBudget * proportionFlex) / 100).toFixed(0)} flex) → Max: ₹${maxCoolerBudget.toFixed(0)}`);

    const eligible = coolerData.filter(cooler => {
        const price = cooler.price || Infinity;
        const airflow = cooler?.specifications?.fan?.max_airflow_cfm || 0;
        return price <= maxCoolerBudget && airflow > 0;
    });

    console.log(` → Found ${eligible.length} eligible cooler(s) in budget.`);

    const sorted = eligible.sort((a, b) => {
        const airflowA = a?.specifications?.fan?.max_airflow_cfm || 0;
        const airflowB = b?.specifications?.fan?.max_airflow_cfm || 0;
        return airflowB - airflowA;
    });

    const selectedCooler = sorted[0] || null;

    if (selectedCooler) {
        const airflow = selectedCooler.specifications?.fan?.max_airflow_cfm || 'N/A';
        console.log(` → Selected Cooler: ${selectedCooler.Name} (${airflow} CFM / ₹${selectedCooler.price})`);
    } else {
        console.warn(" ⚠️ No suitable cooler found.");
    }

    return selectedCooler;
}

module.exports = getTopCooler;
