const fs = require('fs');
const path = require('path');
const proportion = require('./proportion.json');
const ssdData = require('./ssd_db.json'); // make sure this is present

function toTitleCase(str) {
    return str.replace(/\w\S*/g, txt => txt[0].toUpperCase() + txt.substring(1).toLowerCase());
}

function getTopSSD(useCase, budget) {
    console.log(`\n=== SSD FILTER STAGE for ${useCase.toUpperCase()} ===`);

    const formattedUseCase = toTitleCase(useCase);
    const ssdBudget = proportion[formattedUseCase]?.Storage || 0;
    console.log(`SSD Budget Proportion: ${ssdBudget}%`);
    const proportionFlex = 5; // You can tweak this if needed
    const ssdBudgetAbsolute = (budget * ssdBudget);
    const maxSsdBudget = ssdBudgetAbsolute + (ssdBudgetAbsolute * proportionFlex) / 100;

    console.log(`SSD Budget: ₹${ssdBudgetAbsolute.toFixed(0)} (+₹${((ssdBudgetAbsolute * proportionFlex) / 100).toFixed(0)} flex) → Max: ₹${maxSsdBudget.toFixed(0)}`);

    const eligible = ssdData.filter((ssd) => {
        const capacity = ssd.CapacityGB || 0;
        const gen = ssd.Gen || 0;
        const price = ssd.Price || Infinity;

        return (
            price <= maxSsdBudget &&
            capacity >= 512 &&
            capacity <= 4096 &&
            gen >= 4
        );
    });


    console.log(` → Found ${eligible.length} SSD(s) within budget & Gen 4+`);

    const sorted = eligible.sort((a, b) => {
        if (b.CapacityGB === a.CapacityGB) {
            return (b.WriteSpeedMBps || 0) - (a.WriteSpeedMBps || 0);
        }
        return b.CapacityGB - a.CapacityGB;
    });

    const selectedSsd = sorted[0] || null;

    if (selectedSsd) {
        console.log(` → Selected SSD: ${selectedSsd.Name} (${selectedSsd.CapacityGB}GB / ₹${selectedSsd.Price})`);
    } else {
        console.warn(" ⚠️ No suitable SSD found.");
    }

    return selectedSsd;
}

module.exports = getTopSSD;
