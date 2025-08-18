// chipFilter.js
const cpuList = require('./cpu_db.json');
const proportionRules = require('./proportion.json');

const proportionFlex = 20; // in percent — flexibility margin applied only to CPU budget, NOT total budget

/**
 * Main logic to filter CPUs using pure proportion rules (no tiering).
 */
function getTopCPUsByBrand(useCase, totalBudget) {
    console.log(`\n--- CHIP FILTER STAGE for ${useCase.toUpperCase()} @ ₹${totalBudget} ---`);

    // Get CPU proportion directly from proportion.json
    const cpuProportion = proportionRules[useCase]?.CPU || proportionRules["Default"]?.CPU;
    if (!cpuProportion) {
        console.error(`ERROR: No CPU proportion found for "${useCase}".`);
        return { error: `No CPU proportion found for "${useCase}"` };
    }

    // Base CPU budget
    const cpuBudget = Math.round(totalBudget * cpuProportion);
    const flexAmount = Math.round(cpuBudget * (proportionFlex / 100));
    const maxCpuBudget = cpuBudget + flexAmount;

    console.log(`CPU Budget: ₹${cpuBudget} (+₹${flexAmount} flex) → Max: ₹${maxCpuBudget}`);

    // Filter CPUs within budget range
    const cpuPool = cpuList.filter(cpu => {
        const price = cpu.price || cpu.PriceINR || 0;
        return price > 0 && price <= maxCpuBudget;
    });

    console.log(` → Found ${cpuPool.length} CPUs within budget.`);

    const intelCpu = cpuPool
        .filter(cpu => cpu.Brand === "Intel")
        .sort((a, b) => b["Multi Core Score"] - a["Multi Core Score"])[0];

    const amdCpu = cpuPool
        .filter(cpu => cpu.Brand === "AMD")
        .sort((a, b) => b["Multi Core Score"] - a["Multi Core Score"])[0];

    console.log(` → Selected Intel CPU: ${intelCpu?.Processor || "None Found"}`);
    console.log(` → Selected AMD CPU: ${amdCpu?.Processor || "None Found"}`);

    return { intelCpu, amdCpu };
}

module.exports = getTopCPUsByBrand;
