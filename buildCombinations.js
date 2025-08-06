function buildCombinations({
    intelCpu,
    amdCpu,
    nvidiaGpu,
    amdGpu,
    intelMbd,
    amdMbd,
    intelRam,
    amdRam
}) {
    const builds = [];

    // Combo 1: Intel + NVIDIA
    if (intelCpu && nvidiaGpu && intelMbd && intelRam) {
        builds.push({
            brandCombo: "Intel + NVIDIA",
            cpu: intelCpu,
            gpu: nvidiaGpu,
            motherboard: intelMbd,
            ram: intelRam
        });
    } else {
        console.warn("⚠️ Skipping Intel + NVIDIA — Missing part(s)");
    }

    // Combo 2: Intel + AMD GPU
    if (intelCpu && amdGpu && intelMbd && intelRam) {
        builds.push({
            brandCombo: "Intel + AMD",
            cpu: intelCpu,
            gpu: amdGpu,
            motherboard: intelMbd,
            ram: intelRam
        });
    } else {
        console.warn("⚠️ Skipping Intel + AMD — Missing part(s)");
    }

    // Combo 3: AMD + NVIDIA
    if (amdCpu && nvidiaGpu && amdMbd && amdRam) {
        builds.push({
            brandCombo: "AMD + NVIDIA",
            cpu: amdCpu,
            gpu: nvidiaGpu,
            motherboard: amdMbd,
            ram: amdRam
        });
    } else {
        console.warn("⚠️ Skipping AMD + NVIDIA — Missing part(s)");
    }

    // Combo 4: AMD + AMD
    if (amdCpu && amdGpu && amdMbd && amdRam) {
        builds.push({
            brandCombo: "AMD + AMD",
            cpu: amdCpu,
            gpu: amdGpu,
            motherboard: amdMbd,
            ram: amdRam
        });
    } else {
        console.warn("⚠️ Skipping AMD + AMD — Missing part(s)");
    }

    console.log(`\n✅ Generated ${builds.length} valid PC base combination(s).`);
    return builds;
}

module.exports = buildCombinations;
