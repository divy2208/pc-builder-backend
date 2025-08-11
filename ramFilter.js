const ramDB = require('./ram_db.json');
const proportion = require('./proportion.json');

const proportionFlex = 5; // % flex on RAM budget

function determineCpuFrequency(cpu) {
    const baseFreq = typeof cpu.Frequency === 'number' ? cpu.Frequency : 0;
    const ocAvailable = cpu["Overclocking Available"] === true;
    const ocFreq = typeof cpu["Overclocking Upto"] === 'number' ? cpu["Overclocking Upto"] : baseFreq;
    const finalFreq = ocAvailable ? ocFreq : baseFreq;
    console.log(` → CPU Frequency used for RAM filtering: ${finalFreq} MHz`);
    return finalFreq;
}

function getTopRAM(useCase, totalBudget, cpu, mbd) {
    console.log(`\n=== RAM FILTER STAGE for ${useCase.toUpperCase()} ===`);

    const ramBudget = Math.floor(proportion[useCase]["RAM"] * totalBudget);
    const flexAmount = Math.floor(ramBudget * proportionFlex / 100);
    const maxRamBudget = ramBudget + flexAmount;

    console.log(`RAM Budget: ₹${ramBudget} (+₹${flexAmount} flex) → Max: ₹${maxRamBudget}`);

    if (!cpu || !mbd) {
        console.warn(`⚠️ Skipping RAM filtering — CPU or Motherboard not provided`);
        return null;
    }

    const ramType = mbd["RAM Type"];
    const maxSlots = mbd["RAM Slots"];
    const maxCapacity = mbd["Max RAM Capacity (GB)"];
    const cpuFreqMHz = determineCpuFrequency(cpu);

    console.log(` → RAM Type required: ${ramType}`);
    console.log(` → Max RAM Slots: ${maxSlots}`);
    console.log(` → Max RAM Capacity: ${maxCapacity} GB`);

    const compatibleRAMs = [];

    for (const ram of ramDB) {
        const {
            Name,
            price,
            Type,
            KitModules,
            TotalKitCapacityGB,
            SpeedMHz,
            CASLatency
        } = ram;

        let failReason = '';

        if (price > maxRamBudget) failReason = '💸 Price too high';
        else if (Type !== ramType) failReason = '❌ RAM Type mismatch';
        else if (KitModules > maxSlots) failReason = '🔌 Too many modules';
        else if (TotalKitCapacityGB > maxCapacity) failReason = '🧠 Too much capacity';
        else if (SpeedMHz < cpuFreqMHz) failReason = '🐢 Speed below CPU capability';

        if (failReason) {
            console.log(` ✖️ Rejected: ${Name} → ₹${price} | ${failReason}`);
        } else {
            console.log(` ✔️ Accepted: ${Name} → ₹${price} | CAS: ${CASLatency}, Speed: ${SpeedMHz}MHz`);
            compatibleRAMs.push(ram);
        }
    }

    if (compatibleRAMs.length === 0) {
        console.warn(' ⚠️ No compatible RAM found.');
        return null;
    }

    // --- NEW ADDITION: Filter for the highest capacity first ---
    // Find the highest capacity available in our compatible list
    const maxCapacityInList = Math.max(...compatibleRAMs.map(ram => ram.TotalKitCapacityGB));
    console.log(` → Highest available capacity in budget: ${maxCapacityInList}GB.`);

    // Create "List B" containing only RAM kits with that highest capacity
    const highestCapacityRAMs = compatibleRAMs.filter(ram => ram.TotalKitCapacityGB === maxCapacityInList);
    
    // Replace "List A" with "List B" for the final selection step
    compatibleRAMs = highestCapacityRAMs;
    console.log(` → Refined list to ${compatibleRAMs.length} kit(s) with the highest capacity.`);
    // --- END NEW ADDITION ---

    // Sort by CAS latency (lower is better)
    compatibleRAMs.sort((a, b) => a.CASLatency - b.CASLatency);

    const selectedRAM = compatibleRAMs[0];
    console.log(`\n 🏆 Selected RAM: ${selectedRAM.Name} → ₹${selectedRAM.price}`);
    return selectedRAM;
}

module.exports = getTopRAM;
