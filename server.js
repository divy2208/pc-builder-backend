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

        return {
        BrandCombo: b.brandCombo,
        CPU: b.cpu || null,
        GPU: b.gpu || null,
        Motherboard: b.mbd || null,
        RAM: b.ram || null,
        SSD: b.ssd || null,
        Cooler: b.cooler || null,
        PSU: b.psu || null,
        Cabinet: b.cabinet || null,
        TotalPrice: totalPrice,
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
