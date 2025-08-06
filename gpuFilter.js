// gpuFilter.js
const gpuList = require('./gpu_db.json');
const proportionRules = require('./proportion.json');

const proportionFlex = 5; // in percent — flexibility margin applied only to GPU budget

/**
 * Main logic to filter GPUs using pure proportion rules (no tiering).
 */
function getTopGPUsByBrand(useCase, totalBudget) {
    console.log(`\n--- GPU FILTER STAGE for ${useCase.toUpperCase()} @ ₹${totalBudget} ---`);

    // Get GPU proportion directly from proportion.json
    const gpuProportion = proportionRules[useCase]?.GPU || proportionRules["Default"]?.GPU;
    if (!gpuProportion) {
        console.error(`ERROR: No GPU proportion found for "${useCase}".`);
        return { error: `No GPU proportion found for "${useCase}"` };
    }

    // Base GPU budget
    const gpuBudget = Math.round(totalBudget * gpuProportion);
    const flexAmount = Math.round(gpuBudget * (proportionFlex / 100));
    const maxGpuBudget = gpuBudget + flexAmount;

    console.log(`GPU Budget: ₹${gpuBudget} (+₹${flexAmount} flex) → Max: ₹${maxGpuBudget}`);

    // Filter GPUs within budget range
    const gpuPool = gpuList.filter(gpu => {
        const price = gpu.price || gpu.PriceINR || 0;
        return price > 0 && price <= maxGpuBudget;
    });

    console.log(` → Found ${gpuPool.length} GPUs within budget.`);

    const nvidiaGpu = gpuPool
        .filter(gpu => gpu.Brand === "NVIDIA")
        .sort((a, b) => (b["geekbench_multicore"] || 0) - (a["geekbench_multicore"] || 0))[0];

    const amdGpu = gpuPool
        .filter(gpu => gpu.Brand === "AMD")
        .sort((a, b) => (b["geekbench_multicore"] || 0) - (a["geekbench_multicore"] || 0))[0];

    console.log(` → Selected NVIDIA GPU: ${nvidiaGpu?.Name || "None Found"}`);
    console.log(` → Selected AMD GPU: ${amdGpu?.Name || "None Found"}`);

    return { nvidiaGpu, amdGpu };
}

module.exports = getTopGPUsByBrand;
