// backend/utils/connectors.js
// Egyszerű mock megvalósítások, hogy a backend hiba nélkül fusson.

const fs = require('fs');
const path = require('path');

function marketResearch(niche) {
  // Itt lehetne valós OpenAI / API hívás – most csak mock adat
  return {
    niche,
    trends: [
      { term: `${niche} premium`, momentum: 'rising' },
      { term: `${niche} bundle`, momentum: 'steady' },
    ],
    note: 'Mock market research data',
  };
}

function generateProducts(niche) {
  // Egyszerű két termékes lista, hogy legyen mivel dolgozni
  return [
    {
      id: 'p1',
      title: `${capitalize(niche)} Pro Kit`,
      description: `High quality ${niche} starter kit.`,
      price: '$29.99',
      margin: 0.5,
      sku: 'SKU-P1',
      type: 'Kit',
      tags: 'autobuilder,mock',
      image: '',
    },
    {
      id: 'p2',
      title: `${capitalize(niche)} Deluxe Set`,
      description: `Complete ${niche} set with extras.`,
      price: '$49.99',
      margin: 0.55,
      sku: 'SKU-P2',
      type: 'Set',
      tags: 'autobuilder,mock',
      image: '',
    },
  ];
}

function findSuppliers(products) {
  // Mock supplier infó
  return products.map((p) => ({
    productId: p.id,
    supplier: 'MockSupplier Inc.',
    priceUSD: 10,
    shipDays: 10,
    link: 'https://example.com/mock-supplier',
  }));
}

function buildShopPackage({ storeName, products, outDir }) {
  const shopDir = path.join(outDir, 'shop_template');
  if (!fs.existsSync(shopDir)) fs.mkdirSync(shopDir);

  const html =
    '<!doctype html>' +
    '<html><head><meta charset="utf-8">' +
    `<title>${escapeHtml(storeName)}</title>` +
    '</head><body>' +
    `<h1>${escapeHtml(storeName)}</h1>` +
    '<ul>' +
    products
      .map(
        (p) =>
          `<li><h2>${escapeHtml(p.title)}</h2><p>${escapeHtml(
            p.description
          )}</p><p>Price: ${escapeHtml(p.price)}</p></li>`
      )
      .join('') +
    '</ul></body></html>';

  fs.writeFileSync(path.join(shopDir, 'index.html'), html, 'utf8');

  return { name: storeName, previewPath: path.join(shopDir, 'index.html') };
}

function generateMarketingPack(products) {
  return {
    ads: products.flatMap((p) => [
      {
        platform: 'facebook',
        text: `🔥 ${p.title} – Limited stock, order today!`,
      },
      {
        platform: 'google',
        text: `${p.title} – Best deal in ${p.type || 'category'}.`,
      },
    ]),
    imagePrompts: products.map(
      (p) =>
        `High quality product photo of ${p.title}, white background, ecommerce, studio light.`
    ),
  };
}

function createAdPlan({ budget, channels, products }) {
  const activeChannels = Object.keys(channels).filter((k) => channels[k]);
  return {
    dailyBudget: budget,
    channels: activeChannels,
    recommendedBid: Math.max(0.5, budget / 20),
    mainProductId: products[0]?.id || null,
  };
}

function createDashboardTemplate() {
  return {
    metrics: ['revenue', 'ad_spend', 'orders', 'conversion_rate'],
    example: {
      date: '2025-01-01',
      revenue: 120,
      ad_spend: 30,
      orders: 8,
      conversion_rate: 0.035,
    },
  };
}

function createShopifyCSV(products, outDir) {
  const rows = [
    'Handle,Title,Body (HTML),Vendor,Type,Tags,Published,Option1 Name,Option1 Value,Variant Price,Variant SKU,Image Src',
  ];

  products.forEach((p) => {
    rows.push(
      [
        slug(p.title),
        escapeCsv(p.title),
        escapeCsv(p.description),
        'AutoBuilder',
        p.type || '',
        p.tags || '',
        'TRUE',
        'Title',
        'Default',
        stripDollar(p.price),
        p.sku || '',
        p.image || '',
      ].join(',')
    );
  });

  fs.writeFileSync(
    path.join(outDir, 'product_catalog.csv'),
    rows.join('\n'),
    'utf8'
  );
}

function deployInstructions({ storeName }) {
  return [
    '# Deploy Instructions',
    '',
    `1. Import product_catalog.csv into Shopify (Products → Import).`,
    '2. Upload images from the images/ folder if you generated any.',
    `3. Use shop_template/index.html as a reference for your theme (${storeName}).`,
    '4. Use marketing.json and adPlan.json as a base for your Facebook/Google ads.',
  ].join('\n');
}

// --- Helpers ---

function slug(s) {
  return String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function escapeCsv(s) {
  const v = String(s || '').replace(/\"/g, '""');
  return `"${v}"`;
}

function stripDollar(p) {
  return String(p || '').replace(/[^0-9.]/g, '');
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function capitalize(s) {
  const v = String(s || '');
  return v ? v[0].toUpperCase() + v.slice(1) : v;
}

module.exports = {
  marketResearch,
  generateProducts,
  findSuppliers,
  buildShopPackage,
  generateMarketingPack,
  createAdPlan,
  createDashboardTemplate,
  createShopifyCSV,
  deployInstructions,
};
