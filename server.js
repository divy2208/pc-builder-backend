// server.js
const express = require('express');
const cors = require('cors');
const getTopCPUsByBrand = require('./chipFilter.js');
const getTopGPUsByBrand = require('./gpuFilter.js');
const getTopMotherboardsByBrand = require('./mbdFilter.js');
const getTopRAM = require('./ramFilter.js');
const buildCombinations = require('./buildCombinations');
const getTopSSD = require('./ssdFilter');
const getTopCooler = require('./coolerFilter.js');
const getTopPSU = require('./psuFilter.js');
const getTopCabinet = require('./cabinetFilter.js');


// Example imports (adjust paths as per your backend folder structure)
const cpuData = require('./cpu_db.json');
const mbdData = require('./mbd_db.json');
const ramData = require('./ram_db.json');
const ssdData = require('./ssd_db.json');
const hddData = require('./hdds.json');
const psuData = require('./psu_db.json');
const coolerData = require('./cooler_db.json');
const cabinetData = require('./cabinet_db.json');
const gpuData = require('./gpu_db.json');




const app = express();

const PORT = process.env.PORT || 3001;
const allowedOrigins = [
  'https://pc-builder-frontend.pages.dev',
  'https://www.pcbuildguru.com',
  'http://localhost:3000' // for local development
];

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl)
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  }
}));

app.use(express.json());


// Place this entire function in server.js
function generateBuildInsights(build, preferences) {
    const insights = [];
    const useCase = preferences.useCase;

    // --- 1. Top-Level Insight based on Use Case ---
    if (useCase.includes('Gaming')) insights.push('🚀 **Gaming Powerhouse:** Optimized for a high-performance gaming experience.');
    else if (useCase.includes('Streaming') || useCase.includes('Content Creation')) insights.push('🎬 **Creator Ready:** A powerhouse for streaming and content creation.');
    else if (useCase.includes('Workstation') || useCase.includes('AI')) insights.push('🧠 **Workstation Grade:** Built for heavy computational workloads and AI/ML tasks.');
    else if (useCase.includes('Video Editing')) insights.push('🎥 **Editing Suite:** Excellent for smooth, high-resolution video editing and rendering.');
    else insights.push(' balanced all-around performance build.');


    // --- 2. CPU Insights ---
    if (build.CPU?.['Overclocking Available']) insights.push('⚙️ **Overclocking Ready:** The unlocked CPU allows for tweaking to squeeze out maximum performance.');
    if (build.CPU?.Cores >= 16) insights.push(`✅ **Mega-Tasking CPU:** Handles demanding applications with its extremely high ${build.CPU.Cores}-core count.`);
    else if (build.CPU?.Cores >= 8) insights.push(`✅ **High Core Count:** The ${build.CPU.Cores}-core CPU is great for heavy multitasking and demanding games.`);
    
    // --- 3. GPU Insights ---
    if (build.GPU?.VRAM_GB >= 16) insights.push(`✅ **Massive VRAM:** Renders ultra-high resolution textures and complex scenes easily with ${build.GPU.VRAM_GB}GB of VRAM.`);
    else if (build.GPU?.VRAM_GB >= 10) insights.push(`✅ **Generous VRAM:** The ${build.GPU.VRAM_GB}GB of VRAM is ideal for 1440p and entry-level 4K gaming.`);

    // --- 4. RAM & Storage Insights ---
    if (build.RAM?.TotalKitCapacityGB >= 64) insights.push(`✅ **Massive RAM:** Includes ${build.RAM.TotalKitCapacityGB}GB of RAM, perfect for professional-grade video editing or running virtual machines.`);
    else if (build.RAM?.TotalKitCapacityGB >= 32) insights.push(`✅ **Ample RAM:** The ${build.RAM.TotalKitCapacityGB}GB of RAM ensures smooth performance in demanding applications and games.`);
    if (build.SSD?.Gen >= 5) insights.push('⚡️ **Next-Gen Speed:** Features a cutting-edge Gen 5 NVMe SSD for the fastest possible load times.');
    else if (build.SSD?.Gen >= 4) insights.push('⚡️ **Blazing-Fast Storage:** The Gen 4 NVMe SSD ensures rapid system startup and game loading.');

    // --- 5. Motherboard & Platform Insights ---
    if (build.Motherboard?.Socket === 'AM5' || build.Motherboard?.['RAM Type'] === 'DDR5') insights.push('✅ **Future-Proof Platform:** Built on a modern platform with DDR5 memory, ensuring a great upgrade path for years to come.');
    if (preferences.mustHaveFeatures?.includes('Thunderbolt Port') && build.Motherboard?.['USB Ports']?.Rear?.['Thunderbolt 4 Type-C']) insights.push('✅ **Thunderbolt Equipped:** Includes a high-speed Thunderbolt 4 port as requested.');
    if (preferences.wirelessNeeds?.includes('Wi-Fi') && build.Motherboard?.['Wifi Enabled']) insights.push('✅ **Wireless Ready:** Comes with built-in Wi-Fi & Bluetooth for convenient connectivity.');

    // --- 6. Cooling & Cabinet Insights ---
    if (build.Cooler?.Type === 'Liquid') insights.push('💧 **Liquid Cooled:** A liquid AIO cooler ensures the CPU stays cool under heavy, sustained loads.');
    if (build.Cabinet?.specifications?.front_panel_ports?.includes('USB-C')) insights.push('✅ **Modern Connectivity:** The case features a convenient front-panel USB-C port.');

    return insights;
}

app.post('/api/generate-build', (req, res) => {
    console.log('\n[SERVER] Received request at /api/generate-build');

    const { budget, preferences } = req.body;

    if (!budget || !preferences?.useCase) {
        console.error("[SERVER] Missing budget or useCase in preferences.");
        return res.status(400).json({ error: "Missing budget or useCase in preferences." });
    }

    const useCase = Array.isArray(preferences.useCase)
        ? preferences.useCase[0]
        : preferences.useCase;

    // Run CPU Filter
    const cpuResult = getTopCPUsByBrand(useCase, budget);
    if (cpuResult.error) {
        console.error("[SERVER] Error during CPU filtering:", cpuResult.error);
        return res.status(500).json({ error: cpuResult.error });
    }

    // Run GPU Filter
    const gpuResult = getTopGPUsByBrand(useCase, budget);
    if (gpuResult.error) {
        console.error("[SERVER] Error during GPU filtering:", gpuResult.error);
        return res.status(500).json({ error: gpuResult.error });
    }

    const intelCpu = cpuResult.intelCpu;
    const amdCpu = cpuResult.amdCpu;

    const nvidiaGpu = gpuResult.nvidiaGpu;
    const amdGpu = gpuResult.amdGpu;

    if (!intelCpu && !amdCpu) {
        return res.status(500).json({ error: "No compatible CPUs found." });
    }

    // Run Motherboard Filter
    const { intelMbd, amdMbd } = getTopMotherboardsByBrand(useCase, budget, intelCpu, amdCpu);
    if (!intelMbd && !amdMbd) {
        return res.status(500).json({ error: "No compatible motherboards found." });
    }

        // Run RAM Filter (Intel)
    let intelRam = null;
    if (intelCpu) {
        if (intelMbd) {
            intelRam = getTopRAM(useCase, budget, intelCpu, intelMbd);
        } else {
            console.warn(" ⚠️ Intel motherboard not available — Skipping Intel RAM filter.");
        }
    }

    // Run RAM Filter (AMD)
    let amdRam = null;
    if (amdCpu) {
        if (amdMbd) {
            amdRam = getTopRAM(useCase, budget, amdCpu, amdMbd);
        } else {
            console.warn(" ⚠️ AMD motherboard not available — Skipping AMD RAM filter.");
        }
    }

    

        // Now pass each partial build to the next part filter
    

    const builds = buildCombinations({
        intelCpu,
        amdCpu,
        nvidiaGpu,
        amdGpu,
        intelMbd,
        amdMbd,
        intelRam,
        amdRam
    });




    for (const build of builds) {
        console.log(`\n🔧 Processing build: ${build.brandCombo}`);
        // Call SSD, PSU, HDD, Case filters here and extend build
    }

    for (const build of builds) {
        const brandCombo = build.brandCombo;

        if (brandCombo.includes("Intel")) {
            build.mbd = intelMbd;
        } else if (brandCombo.includes("AMD")) {
            build.mbd = amdMbd;
        }

        // other components...
    }


    const ssd = getTopSSD(useCase, budget);
    
    for (const build of builds) {
        build.ssd = ssd;
    }

    const cooler = getTopCooler(useCase, budget);

    for (const build of builds) {
        build.cooler = cooler;
    }

    for (const build of builds) {
        console.log(`\n🔌 Running PSU filter for: ${build.brandCombo}`);

        const cpu = build.cpu;
        const gpu = build.gpu;
        const cooler = build.cooler;

        if (!cpu || !gpu || !cooler) {
            console.warn(` ⚠️ Skipping PSU filter for ${build.brandCombo} — Missing CPU, GPU, or Cooler`);
            continue;
        }

        const psu = getTopPSU(useCase, budget, cpu, gpu, cooler);

        if (!psu) {
            console.warn(` ⚠️ No PSU found for ${build.brandCombo}`);
            build.skip = true;
        } else {
            build.psu = psu;
        }
    }

    for (const build of builds) {
        const cabinet = getTopCabinet(useCase, budget, build);
        build.cabinet = cabinet;
    }

    console.log("\n====================== FINAL BUILDS ======================\n");

    builds.forEach((build, index) => {
        if (build.skip) {
            console.log(`❌ BUILD ${index + 1}: ${build.brandCombo} — Skipped due to missing components.\n`);
            return;
        }

        console.log(`✅ BUILD ${index + 1}: ${build.brandCombo}`);
        console.log(`CPU      : ${build.cpu?.Processor || "❌ Missing"}`);
        console.log(`GPU      : ${build.gpu?.Name || "❌ Missing"}`);
        console.log(`Motherbd : ${build.mbd?.Name || "❌ Missing"}`);
        console.log(`RAM      : ${build.ram?.Name || "❌ Missing"}`);
        console.log(`SSD      : ${build.ssd?.Name || "❌ Missing"}`);
        console.log(`Cooler   : ${build.cooler?.Name || "❌ Missing"}`);
        console.log(`PSU      : ${build.psu?.Name || "❌ Missing"}`);
        console.log(`Cabinet  : ${build.cabinet?.name || "❌ Missing"}`);
        console.log("-------------------------------------------------------\n");
    });

    

    // Final response with completed builds
    const completedBuilds = builds
    .filter(b => !b.skip)
    .map(b => {
        const totalPrice =
        (b.cpu?.price || 0) +
        (b.gpu?.price || 0) +
        (b.mbd?.price || 0) +
        (b.ram?.price || 0) +
        (b.ssd?.price || 0) +
        (b.cooler?.price || 0) +
        (b.psu?.price || 0) +
        (b.cabinet?.price || 0);

        // --- NEW: Generate insights for this specific build ---
    const insights = generateBuildInsights(
        { CPU: b.cpu, GPU: b.gpu, Motherboard: b.mbd, RAM: b.ram, SSD: b.ssd }, 
        preferences
    );


        return {
          BrandCombo: b.brandCombo,
          CPU: b.cpu ? { ...b.cpu, link: b.cpu.link || null } : null,
          GPU: b.gpu ? { ...b.gpu, link: b.gpu.link || null } : null,
          Motherboard: b.mbd ? { ...b.mbd, link: b.mbd.link || null } : null,
          RAM: b.ram ? { ...b.ram, link: b.ram.link || null } : null,
          SSD: b.ssd ? { ...b.ssd, link: b.ssd.link || null } : null,
          Cooler: b.cooler ? { ...b.cooler, link: b.cooler.link || null } : null,
          PSU: b.psu ? { ...b.psu, link: b.psu.link || null } : null,
          Cabinet: b.cabinet ? { ...b.cabinet, link: b.cabinet.link || null } : null,
          TotalPrice: totalPrice,
          Insights: insights,
        };

    });

    if (completedBuilds.length === 0) {
    return res.status(500).json({ error: "No viable PC builds were generated." });
    }

    res.json({ builds: completedBuilds });





});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`[SERVER] PC Builder backend running at http://0.0.0.0:${PORT} (Render ready)`);
});



// Path param version
// Accept /api/components/:type
app.get('/api/components/:type', (req, res) => {
  handleComponentsRequest(req.params.type, res);
});

// Accept /api/components?type=cpu
app.get('/api/components', (req, res) => {
  handleComponentsRequest(req.query.type, res);
});

function handleComponentsRequest(type, res) {
  if (!type) {
    return res.status(400).json({ error: 'Missing type' });
  }

  const processData = (data, nameKey, priceKey, prefix) =>
    data
      .filter(item => item[priceKey] != null)
      .map((item, i) => ({
        id: `${prefix}-${i}`,
        name: item[nameKey],
        price: item[priceKey]
      }));

  let data;
  switch (type.toLowerCase()) {
    case 'cpu':
      data = processData(cpuData, 'Processor', 'price', 'cpu');
      break;
    case 'motherboard':
      data = processData(mbdData, 'Name', 'price', 'mbd');
      break;
    case 'gpu':
      data = processData(gpuData, 'Name', 'price', 'gpu');
      break;
    case 'ram':
      data = processData(ramData, 'Name', 'price', 'ram');
      break;
    case 'ssd':
      data = processData(ssdData, 'Name', 'Price', 'ssd');
      break;
    case 'hdd':
      data = processData(hddData, 'Name', 'PriceINR', 'hdd');
      break;
    case 'psu':
      data = processData(psuData, 'Name', 'Price', 'psu');
      break;
    case 'cooler':
      data = processData(coolerData, 'Name', 'price', 'cooler');
      break;
    case 'cabinet':
      data = processData(cabinetData, 'name', 'price', 'cab');
      break;
    default:
      return res.status(400).json({ error: 'Invalid part type' });
  }

  res.json(data);
}







//To get all details of a specific component
app.post('/api/component-details', (req, res) => {
  const { type, ids } = req.body;
  if (!type || !Array.isArray(ids)) {
    return res.status(400).json({ error: 'Invalid request body' });
  }

  const findData = (data, prefix) => {
    return data
      .map((item, i) => ({ ...item, id: `${prefix}-${i}` }))
      .filter(item => ids.includes(item.id));
  };

  let result;
  switch (type) {
    case 'cpu':
      result = findData(cpuData, 'cpu');
      break;
    case 'motherboard':
      result = findData(mbdData, 'mbd');
      break;
    case 'gpu':
      result = findData(gpuData, 'gpu');
      break;
    case 'ram':
      result = findData(ramData, 'ram');
      break;
    case 'ssd':
      result = findData(ssdData, 'ssd');
      break;
    case 'hdd':
      result = findData(hddData, 'hdd');
      break;
    case 'psu':
      result = findData(psuData, 'psu');
      break;
    case 'cooler':
      result = findData(coolerData, 'cooler');
      break;
    case 'cabinet':
      result = findData(cabinetData, 'cab');
      break;
    default:
      return res.status(400).json({ error: 'Invalid part type' });
  }

  res.json(result);
});
