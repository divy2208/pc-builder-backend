const psuData = require('./psu_db.json');
const proportion = require('./proportion.json');

function getNumericTDP(tdpString) {
    const numeric = parseInt(tdpString?.toString().replace(/\D/g, ""), 10);
    return isNaN(numeric) ? 0 : numeric;
}

function getTopPSU(useCase, budget, cpu, gpu, cooler) {
    console.log(`\n=== PSU FILTER STAGE for ${useCase.toUpperCase()} ===`);

    const proportionFlex = 5;
    const formattedUseCase = useCase.replace(/\w\S*/g, txt => txt[0].toUpperCase() + txt.slice(1).toLowerCase());
    const psuProportion = proportion[formattedUseCase]?.PSU || 0;

    const psuBudget = (budget * psuProportion);
    const maxPsuBudget = psuBudget + (psuBudget * proportionFlex) / 100;

    console.log(`PSU Budget: ₹${psuBudget.toFixed(0)} (+₹${((psuBudget * proportionFlex) / 100).toFixed(0)} flex) → Max: ₹${maxPsuBudget.toFixed(0)}`);

    const cpuTdp = getNumericTDP(cpu?.TDP);
    const gpuTdp = getNumericTDP(gpu?.TDP);
    const coolerTdp = cooler?.specifications?.performance?.tdp_rating_w || 0;

    const additionalWattage = 50; // motherboard, RAM, SSDs, fans
    const requiredWattage = cpuTdp + gpuTdp + coolerTdp + additionalWattage;
    const recommendedWattage = Math.ceil(requiredWattage * 1.25); // 25% headroom

    console.log(`→ CPU TDP: ${cpuTdp}W`);
    console.log(`→ GPU TDP: ${gpuTdp}W`);
    console.log(`→ Cooler TDP: ${coolerTdp}W`);
    console.log(`→ Additional Components: ${additionalWattage}W`);
    console.log(`→ Total Required Wattage (with headroom): ${recommendedWattage}W`);

    const eligible = psuData.filter(psu =>
        psu.Price <= maxPsuBudget && psu.Wattage >= recommendedWattage
    );

    console.log(` → Found ${eligible.length} PSU(s) matching wattage & budget`);

    const sortByEfficiency = { Bronze: 1, Silver: 2, Gold: 3, Platinum: 4, Titanium: 5 };
    const sorted = eligible.sort((a, b) => {
        const effA = sortByEfficiency[a.Efficiency || 'Bronze'] || 0;
        const effB = sortByEfficiency[b.Efficiency || 'Bronze'] || 0;

        if (effB === effA) {
            return a.price - b.price;
        }

        return effB - effA;
    });

    const selected = sorted[0] || null;

    if (selected) {
        console.log(` → Selected PSU: ${selected.Name} (${selected.Wattage}W / ₹${selected.Price})`);
    } else {
        console.warn(` ⚠️ No suitable PSU found.`);
    }

    return selected;
}

module.exports = getTopPSU;
