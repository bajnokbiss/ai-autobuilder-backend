// backend/workflow/orchestrator.js
// A fő folyamat: piackutatás → termékek → beszállítók → webshop csomag → marketing → dashboard.

const fs = require('fs');
const path = require('path');
const connectors = require('../utils/connectors');

async function run(options) {
  const {
    niche = 'travel accessories',
    storeName = '',
    budget = 20,
    channels = { facebook: true, google: true },
    oneClick = false, // jelenleg nem használjuk külön
    outDir,
  } = options || {};

  if (!outDir) {
    throw new Error('run() requires outDir path');
  }

  // 1) Piackutatás
  const market = connectors.marketResearch(niche);
  fs.writeFileSync(
    path.join(outDir, 'market.json'),
    JSON.stringify(market, null, 2),
    'utf8'
  );

  // 2) Termékötletek
  const products = connectors.generateProducts(niche);
  fs.writeFileSync(
    path.join(outDir, 'products.json'),
    JSON.stringify(products, null, 2),
    'utf8'
  );

  // 3) Beszállítók
  const suppliers = connectors.findSuppliers(products);
  fs.writeFileSync(
    path.join(outDir, 'suppliers.json'),
    JSON.stringify(suppliers, null, 2),
    'utf8'
  );

  // 4) Webshop csomag
  const shop = connectors.buildShopPackage({
    storeName: storeName || `${capitalize(niche)} Store`,
    products,
    outDir,
  });

  // 5) Marketing csomag
  const marketing = connectors.generateMarketingPack(products);
  fs.writeFileSync(
    path.join(outDir, 'marketing.json'),
    JSON.stringify(marketing, null, 2),
    'utf8'
  );

  // 6) Hirdetési terv
  const adPlan = connectors.createAdPlan({ budget, channels, products });
  fs.writeFileSync(
    path.join(outDir, 'adPlan.json'),
    JSON.stringify(adPlan, null, 2),
    'utf8'
  );

  // 7) Dashboard minta
  const dashboard = connectors.createDashboardTemplate();
  fs.writeFileSync(
    path.join(outDir, 'dashboard.json'),
    JSON.stringify(dashboard, null, 2),
    'utf8'
  );

  // 8) Shopify CSV
  connectors.createShopifyCSV(products, outDir);

  // 9) Deploy leírás
  const deployReadme = connectors.deployInstructions({
    storeName: shop.name,
  });
  fs.writeFileSync(
    path.join(outDir, 'deploy_instructions.md'),
    deployReadme,
    'utf8'
  );

  return {
    market,
    products,
    suppliers,
    shop,
    marketing,
    adPlan,
    dashboard,
  };
}

function capitalize(s) {
  const v = String(s || '');
  return v ? v[0].toUpperCase() + v.slice(1) : v;
}

module.exports = { run };
