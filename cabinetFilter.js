const cabinetData = require('./cabinet_db.json');
const proportion = require('./proportion.json');

function toTitleCase(str) {
  return str.replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase());
}

function normalizeFormFactor(ff) {
  const map = {
    'ATX': 'ATX',
    'MATX': 'Micro-ATX',
    'MICRO-ATX': 'Micro-ATX',
    'MINI-ITX': 'Mini-ITX',
    'ITX': 'Mini-ITX',
    'EATX': 'EATX',
    'EXTENDED-ATX': 'EATX'
  };
  return map[ff.trim().toUpperCase()] || ff;
}

function getCompatibleCabinet(useCase, budget, build) {
  const brandCombo = build.brandCombo;
  const formattedUseCase = toTitleCase(useCase);
  const cabinetBudgetRatio = proportion[formattedUseCase]?.Cabinet || 0;
  const proportionFlex = 5;

  const cabinetBudget = (budget * cabinetBudgetRatio);
  const maxCabinetBudget = cabinetBudget + (cabinetBudget * proportionFlex) / 100;

  console.log(`\n=== CABINET FILTER STAGE for ${brandCombo} ===`);
  console.log(`Cabinet Budget: ₹${cabinetBudget.toFixed(0)} (+₹${((cabinetBudget * proportionFlex) / 100).toFixed(0)} flex) → Max: ₹${maxCabinetBudget.toFixed(0)}`);

  const mbd = build.motherboard;
  const gpu = build.gpu;
  const cooler = build.cooler;
  const psu = build.psu;

  if (!mbd || !gpu || !cooler || !psu) {
    console.warn(` ⚠️ Skipping cabinet filter — Missing components.`);
    return null;
  }

  const mbdFormFactor = normalizeFormFactor(mbd['Form Factor'] || '');
  const gpuLength = Number(gpu['Length (mm)']) || 0;
  const coolerHeight = Number(cooler?.specifications?.heatsink?.dimensions_mm?.height) || 0;
  const psuLength = Number(psu?.specifications?.length_mm) || 150;

  console.log(` → MBD Form Factor: ${mbdFormFactor}`);
  console.log(` → GPU Length: ${gpuLength}mm`);
  console.log(` → Cooler Height: ${coolerHeight}mm`);
  console.log(` → PSU Length: ${psuLength}mm`);

  const eligible = cabinetData.filter(cab => {
    const price = cab.price || Infinity;
    const supportedFormFactors = cab?.specifications?.motherboard_support || [];
    const maxGpuLength = cab?.specifications?.clearances_mm?.max_gpu_length || 0;
    const maxCoolerHeight = cab?.specifications?.clearances_mm?.max_cpu_cooler_height || 0;
    const maxPsuLength = cab?.specifications?.clearances_mm?.max_psu_length || 0;

    return (
      price <= maxCabinetBudget &&
      supportedFormFactors.includes(mbdFormFactor) &&
      maxGpuLength >= gpuLength &&
      maxCoolerHeight >= coolerHeight &&
      maxPsuLength >= psuLength
    );
  });

  console.log(` → Found ${eligible.length} compatible cabinets.`);

  if (eligible.length === 0) {
    console.warn(" ⚠️ No compatible cabinet found.");
    return null;
  }

  const sorted = eligible.sort((a, b) => a.price - b.price);
  const selected = sorted[0];

  console.log(` → Selected Cabinet: ${selected.name} (₹${selected.price})`);
  return selected;
}

module.exports = getCompatibleCabinet;