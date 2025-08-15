// mbdFilter.js
const motherboardList = require('./mbd_db.json');
const proportionRules = require('./proportion.json');

const proportionFlex = 50; // percentage flexibility

// --- ADDITION: Chipset priority rules based on CPU family ---
const chipsetPriorities = {
    "Ryzen 9": ["X670E"],
    "i9": ["Z790"],
    "Ryzen 7": ["X670"],
    "i7": ["Z790"],
    "Ryzen 5": ["B650E"],
    "i5": ["B760"],
    "Ryzen 3": ["A620"],
    "i3": ["B760"]
};
// --- END ADDITION ---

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

    // --- ADDITION: Optional chipset filter logic ---
    const cpuFamily = cpu.family;
    const preferredChipsets = chipsetPriorities[cpuFamily];
    if (preferredChipsets && matchingBoards.length > 0) {
        console.log(` → CPU Family: ${cpuFamily} → Applying preferred chipsets: [${preferredChipsets.join(', ')}]`);
        const priorityFilteredBoards = matchingBoards.filter(mbd => preferredChipsets.includes(mbd.Chipset));

        if (priorityFilteredBoards.length > 0) {
            console.log(` → Found ${priorityFilteredBoards.length} boards with preferred chipsets.`);
            matchingBoards = priorityFilteredBoards; // List B becomes the new list
        } else {
            console.log(` → No boards found with preferred chipsets. Continuing with original list.`);
        }
    }
    // --- END ADDITION ---

    // --- NEW ADDITION: Optional RGB Header filter logic ---
    if (matchingBoards.length > 0) {
        console.log(` → Applying optional filter for RGB Header.`);
        const rgbFilteredBoards = matchingBoards.filter(mbd => mbd["RGB Header"] === true);

        if (rgbFilteredBoards.length > 0) {
            console.log(` → Found ${rgbFilteredBoards.length} boards with an RGB Header. Refining list.`);
            matchingBoards = rgbFilteredBoards; // List B is the new list
        } else {
            console.log(` → No boards with an RGB Header found. Continuing with the current list.`);
        }
    }
    // --- END NEW ADDITION ---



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

    let intelMbd = null;
    let amdMbd = null;

    // Only search for an Intel motherboard IF an Intel CPU was found
    if (intelCpu) {
        intelMbd = filterMotherboardsForCPU(intelCpu, "Intel", eligibleMbd);
    }

    // Only search for an AMD motherboard IF an AMD CPU was found
    if (amdCpu) {
        amdMbd = filterMotherboardsForCPU(amdCpu, "AMD", eligibleMbd);
    }

    if (!intelMbd && !amdMbd) {
        console.warn(" ⚠️ No suitable motherboards found for either Intel or AMD.");
        return null;
    }
    console.log(`\n=== MBD FILTER RESULTS ===`);
    return { intelMbd, amdMbd };
}

module.exports = getTopMotherboardsByBrand;
