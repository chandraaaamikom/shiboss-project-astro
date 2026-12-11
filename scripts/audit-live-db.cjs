const fs = require('fs');
const env = Object.fromEntries(
  fs.readFileSync('.env.local', 'utf8')
    .split(/\r?\n/)
    .filter(Boolean)
    .filter((line) => !line.startsWith('#'))
    .map((line) => {
      const index = line.indexOf('=');
      return [line.slice(0, index), line.slice(index + 1)];
    }),
);
const base = env.VITE_SUPABASE_URL;
const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
const headers = { apikey: key, Authorization: `Bearer ${key}` };

const anomalies = [];
const check = (condition, message) => { if (!condition) anomalies.push(message); };

async function main() {
  const menuRes = await fetch(`${base}/rest/v1/menu_items?select=*&limit=1000`, { headers });
  const menu = await menuRes.json();
  console.log('menu rows:', menu.length, 'status:', menuRes.status);

  const byId = new Map(menu.map((item) => [item.id, item]));
  const categories = {};
  for (const item of menu) categories[item.category] = (categories[item.category] || 0) + 1;
  console.log('categories:', categories);

  check(menu.length === 87, `expected 87 items, got ${menu.length}`);
  check(menu.every((item) => item.is_customer_visible), 'some items are not customer visible');
  check(menu.every((item) => item.is_available), 'some items are unavailable');
  const hotlinked = menu.filter((item) => /googleusercontent|lh3\.google/i.test(item.image_url || ''));
  check(hotlinked.length === 0, `menu still hotlinks photos: ${hotlinked.map((item) => item.name).join(', ')}`);
  check(new Set(menu.map((item) => item.id)).size === menu.length, 'duplicate ids');
  check(new Set(menu.map((item) => item.code)).size === menu.length, 'duplicate codes');

  const suhuItems = menu.filter((item) =>
    (item.option_groups || []).some((group) => group.id === 'suhu'),
  );
  const suhuOutsideAllowed = suhuItems.filter(
    (item) => !(item.category === 'Special Susu' || item.category === 'Minuman Lainnya' || item.category === 'Varian Telur'),
  );
  check(suhuOutsideAllowed.length === 0, `suhu offered outside drinks: ${suhuOutsideAllowed.map((item) => item.name).join(', ')}`);

  for (const id of ['stm-jahe', 'stm-coklat', 'stm-kopi', 'susu-telur-madu']) {
    const item = byId.get(id);
    check(item, `missing warm-only item ${id}`);
    check(item && (item.option_groups || []).length === 0, `${id} should be warm-only without options`);
  }

  for (const item of menu.filter((entry) => entry.category === 'Special Susu')) {
    const group = (item.option_groups || []).find((entry) => entry.id === 'tambahan');
    const option = group?.options.find((entry) => entry.id === 'roti-kapal');
    check(option && option.price_delta === 2000, `${item.id} missing Roti Kapal +2000`);
  }
  const teler = byId.get('es-teler');
  const telerRoti = (teler?.option_groups || []).find((entry) => entry.id === 'tambahan')?.options.find((entry) => entry.id === 'roti-kapal');
  check(telerRoti && telerRoti.price_delta === 2000, 'es-teler missing Roti Kapal +2000');

  check(byId.get('milkshake-regal')?.price === 14000, 'milkshake-regal price must be 14000');

  const legacy = ['susu-kacang', 'milkshake-nutella', 'nasi-ayam-crispy', 'chicken-katsu', 'rice-bowl'];
  for (const id of legacy) check(!byId.has(id), `legacy item still present: ${id}`);

  const searchHits = menu.filter((item) => item.name.toLowerCase().includes('susu')).length;
  const descriptionOnly = menu.filter(
    (item) => !item.name.toLowerCase().includes('susu') && item.description.toLowerCase().includes('susu'),
  ).length;
  console.log(`name matches for "susu": ${searchHits}; description-only matches (must be hidden): ${descriptionOnly}`);

  const tablesRes = await fetch(`${base}/rest/v1/dining_tables?select=code,label,is_active&order=code`, { headers });
  const tables = await tablesRes.json();
  console.log('dining tables:', tables.length, 'all active:', tables.every((table) => table.is_active));
  check(tables.length >= 15, 'expected at least 15 dining tables');
  check(tables.every((table) => /^\d{1,3}$/.test(String(Number(table.code.replace(/\D+/g, ''))))), 'bad table code');

  const rpcRes = await fetch(`${base}/rest/v1/rpc/get_customer_order`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_order_id: '00000000-0000-0000-0000-000000000000', p_customer_access_token: 'a'.repeat(64) }),
  });
  const rpcBody = await rpcRes.text();
  console.log('get_customer_order guard:', rpcRes.status, rpcBody.slice(0, 120));
  check(rpcRes.status >= 400, 'get_customer_order should reject an unknown order');

  const badOrder = await fetch(`${base}/rest/v1/rpc/create_dine_in_order`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      p_table_number: '04',
      p_customer_name: 'audit',
      p_kitchen_notes: '',
      p_payment_method: 'qris',
      p_request_id: crypto.randomUUID(),
      p_customer_access_token: 'b'.repeat(64),
      p_items: [],
    }),
  });
  const badOrderBody = await badOrder.text();
  console.log('create_dine_in_order guard:', badOrder.status, badOrderBody.slice(0, 160));
  check(badOrder.status >= 400, 'empty order should be rejected');

  console.log('\nANOMALIES:', anomalies.length);
  for (const anomaly of anomalies) console.log('-', anomaly);
}

main().catch((error) => {
  console.error('AUDIT FAILED:', error.message);
  process.exitCode = 1;
});
