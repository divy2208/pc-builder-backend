// mbdFilter.js
const motherboardList = require('./mbd_db.json');
const proportionRules = require('./proportion.json');

const proportionFlex = 5; // percentage flexibility

function getBudget(useCase, totalBudget) {
    const mbdProportion = proportionRules[useCase]?.Motherboard || proportionRules["Default"].Motherboard;
    const mbdBudget = Math.round(totalBudget * mbdProportion);
    const flex = Math.round(mbdBudget * (proportionFlex / 100));
    const maxBudget = mbdBudget + flex;

    console.log(`Motherboard Budget: ₹${mbdBudget} (+₹${flex} flex) → Max: ₹${maxBudget}`);
    return { mbdBudget, maxBudget };
}

function determineRamType(cpu) {
    const baseFreq = typeof cpu.Frequency === "number" ? cpu.Frequency : 0;
    const overclockingEnabled = cpu["Overclocking Available"] === true;
    const maxFreq = overclockingEnabled && typeof cpu["Overclocking Upto"] === "number"
        ? cpu["Overclocking Upto"]
        : baseFreq;

    const ramType = maxFreq >= 4000 ? "DDR5" : "DDR4";
    console.log(` → CPU Frequency: ${maxFreq} MHz → Selected RAM Type: ${ramType}`);
    return ramType;
}

function filterMotherboardsForCPU(cpu, brand, mbdPool) {
    console.log(`\n--- MBD FILTER: ${brand.toUpperCase()} ---`);
    const socket = cpu.Socket;
    const cpuGen = cpu["Processor Generation"];
    const requiredRamType = determineRamType(cpu);

    console.log(` → Matching Socket: ${socket}`);
    console.log(` → Matching CPU Gen: ${cpuGen}`);
    console.log(` → Required RAM Type: ${requiredRamType}`);

    let matchingBoards = mbdPool.filter(mbd =>
        mbd.Socket === socket &&
        mbd["Supported CPU Generations"]?.includes(cpuGen) &&
        mbd["RAM Type"] === requiredRamType
    );

    console.log(` → Matching Boards after Socket, Gen, RAM Type: ${matchingBoards.length}`);

    matchingBoards.sort((a, b) => (a.price || 0) - (b.price || 0));

    const wifiMbd = matchingBoards.find(mbd => mbd["Wifi Enabled"] === true);
    const selected = wifiMbd || matchingBoards[0];

    if (!selected) {
        console.warn(` ⚠️ No compatible ${brand} motherboard found.`);
    } else {
        console.log(` → Selected ${brand} MBD: ${selected.Name} (₹${selected.price})`);
    }

    return selected || null;
}

/**
 * Main export: get compatible motherboards for both Intel and AMD
 */
function getTopMotherboardsByBrand(useCase, totalBudget, intelCpu, amdCpu) {
    console.log(`\n=== MBD FILTER STAGE for ${useCase.toUpperCase()} ===`);

    const { maxBudget } = getBudget(useCase, totalBudget);
    const eligibleMbd = motherboardList.filter(mbd => mbd.price > 0 && mbd.price <= maxBudget);

    console.log(` → Found ${eligibleMbd.length} eligible motherboards in budget.`);

    const intelMbd = filterMotherboardsForCPU(intelCpu, "Intel", eligibleMbd);
    const amdMbd = filterMotherboardsForCPU(amdCpu, "AMD", eligibleMbd);

    return { intelMbd, amdMbd };
}

module.exports = getTopMotherboardsByBrand;
