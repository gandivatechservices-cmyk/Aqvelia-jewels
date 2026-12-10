/**
 * Lists the Aqvelia products on the LIVE API (NEXT_PUBLIC_API_URL) from a folder of design photos:
 *   <root>/<Category>/<code>/<code>@R|W|Y-#viweN.png   (W = Silver, Y = Gold Plated, R = Rose Gold Plated)
 * One product per design, three variants, each with its own photos. Re-running skips products that already exist.
 *
 *   PowerShell:
 *     $env:AQ_EMAIL="admin@example.com"; $env:AQ_PASSWORD="..."
 *     node scripts/list-aqvelia-products.mjs E:\prod --dry-run     # preview, uploads nothing
 *     node scripts/list-aqvelia-products.mjs E:\prod               # real run
 *   Optional: AQ_API (default https://api.ornivajewels.com/api), AQ_CATALOG (default "Silver Essentials").
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const API = (process.env.AQ_API || "https://api.ornivajewels.com/api").replace(/\/+$/, "");
const DOMAIN = "6a8be840377caaaf907d26ee"; // Jewellery
const CATALOG_NAME = process.env.AQ_CATALOG || "Silver Essentials";
const BRAND = "Aqvelia";
const [root, flag] = [process.argv[2], process.argv[3]];
const dry = flag === "--dry-run";
if (!root) throw new Error("Pass the photo folder, e.g. E:\prod");
if (!process.env.AQ_EMAIL || !process.env.AQ_PASSWORD) throw new Error("Set AQ_EMAIL and AQ_PASSWORD first");

const FOLDERS = {
  Bracelets: { category: "Bracelets", label: "Bracelet", price: 3499, sku: "BR" },
  Earrings: { category: "Earrings", label: "Earrings", price: 2499, sku: "ER" },
  "Engagement Rings": { category: "Engagement Rings", label: "Engagement Ring", price: 4999, sku: "ENG" },
  Necklace: { category: "Necklaces", label: "Necklace", price: 4499, sku: "NK" },
  "Wedding Bnads": { category: "Wedding Bands", label: "Wedding Band", price: 3299, sku: "WB" },
  pendants: { category: "Pendants", label: "Pendant", price: 2299, sku: "PD" },
};
const METALS = [
  { letter: "W", name: "Silver", color: "Default Silver", sku: "SLV", extra: 0 },
  { letter: "Y", name: "Gold Plated", color: "Gold Plated", sku: "GP", extra: 300 },
  { letter: "R", name: "Rose Gold Plated", color: "Rose Gold Plated", sku: "RGP", extra: 300 },
];
const STOCK = 10;
const markup = (p) => Math.round((p * 1.25) / 100) * 100 - 1;

let token = "";
async function call(method, path, body) {
  const res = await fetch(API + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${JSON.stringify(json).slice(0, 400)}`);
  return json.data ?? json;
}
async function upload(file) {
  const { uploadUrl, publicUrl } = await call("POST", "/uploads/presign", { fileName: file.split(/[\/]/).pop(), contentType: "image/png", folder: "products" });
  const res = await fetch(uploadUrl, { method: "PUT", headers: { "Content-Type": "image/png" }, body: readFileSync(file) });
  if (!res.ok) throw new Error(`Upload failed ${res.status} for ${file}`);
  return publicUrl;
}

const login = await call("POST", "/auth/login", { email: process.env.AQ_EMAIL, password: process.env.AQ_PASSWORD });
token = login.accessToken;
if (!token) throw new Error("Login did not return a token");

const catalogs = await call("GET", `/catalogs?domainId=${DOMAIN}`);
const catalog = catalogs.find((c) => c.name.toLowerCase() === CATALOG_NAME.toLowerCase());
if (!catalog) throw new Error(`Catalog "${CATALOG_NAME}" not found. Available: ${catalogs.map((c) => c.name).join(", ")}`);
console.log(`catalog  ${catalog.name}`);

let brands = await call("GET", `/brands?domainId=${DOMAIN}`);
let brand = brands.find((b) => b.name.toLowerCase() === BRAND.toLowerCase());
if (!brand) {
  console.log(`brand    + ${BRAND}`);
  if (!dry) brand = await call("POST", "/brands", { domainId: DOMAIN, name: BRAND, description: "Aqvelia Diamond Jewellery" });
}
const categories = await call("GET", `/categories?domainId=${DOMAIN}`);

for (const [folder, cfg] of Object.entries(FOLDERS)) {
  const wanted = cfg.category.toLowerCase();
  let category = categories.find((c) => c.name.toLowerCase() === wanted && !c.parentCategoryId);
  if (!category) {
    console.log(`category + ${cfg.category}`);
    if (!dry) { category = await call("POST", "/categories", { domainId: DOMAIN, name: cfg.category, type: "category" }); categories.push(category); }
  }
  const designs = readdirSync(join(root, folder), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
  for (const [i, code] of designs.entries()) {
    const name = `${cfg.label} ${code}`;
    const found = await call("GET", `/products?domainId=${DOMAIN}&search=${encodeURIComponent(code)}&limit=50`);
    if ((found.items || []).some((p) => p.name === name)) { console.log(`skip     ${name} (exists)`); continue; }
    const dir = join(root, folder, code);
    const files = readdirSync(dir);
    const base = cfg.price + i * 200;
    const variants = [];
    for (const mt of METALS) {
      const photos = files.filter((f) => f.includes(`@${mt.letter}-#viwe`) && f.endsWith(".png")).sort();
      if (!photos.length) throw new Error(`No ${mt.letter} photos in ${dir}`);
      const price = Math.round((base + mt.extra) / 100) * 100 - 1;
      const images = dry ? photos : await Promise.all(photos.map((f) => upload(join(dir, f))));
      variants.push({
        sku: `AQ-${cfg.sku}-${code}-${mt.sku}`.toUpperCase().replace(/[^A-Z0-9-]/g, ""),
        name: mt.name, attributes: { metal: "Silver", purity: "925", color: mt.color },
        price, basePrice: markup(price), stock: STOCK, images, isActive: true,
      });
    }
    if (dry) { console.log(`DRY      ${name} [${cfg.category}]`, variants.map((v) => `${v.name} Rs${v.price} ${v.images.length} photos`).join(" | ")); continue; }
    await call("POST", "/products", {
      domainId: DOMAIN, catalogId: catalog._id, categoryId: category._id, brandId: brand._id, name,
      description: `${name} from Aqvelia Diamond Jewellery. Crafted in 925 sterling silver with a sparkling finish, available in classic silver, gold plated and rose gold plated.`,
      basePrice: variants[0].price, mrp: variants[0].basePrice, isActive: true,
      attributes: { metal: "Silver", purity: "925", designCode: code },
      images: variants[0].images, variants,
    });
    console.log(`created  ${name} [${cfg.category}] ${variants.length} variants`);
  }
}
