import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { after, before, test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';

let server;
let baseUrl;

before(async () => {
  execFileSync(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build'], {
    cwd: process.cwd(),
    env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
    stdio: 'ignore',
  });
  const probe = net.createServer();
  await new Promise((resolve) => probe.listen(0, '127.0.0.1', resolve));
  const port = probe.address().port;
  await new Promise((resolve) => probe.close(resolve));
  baseUrl = `http://127.0.0.1:${port}`;
  server = spawn(process.execPath, ['server.js'], {
    cwd: process.cwd(),
    env: { ...process.env, PORT: String(port) },
    stdio: 'ignore',
  });

  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      if ((await fetch(`${baseUrl}/healthz`)).ok) return;
    } catch {}
    await delay(100);
  }
  throw new Error('Express server did not start');
});

after(async () => {
  if (!server) return;
  const exited = new Promise((resolve) => server.once('exit', resolve));
  server.kill();
  await Promise.race([exited, delay(2000)]);
});

test('Express serves Astro customer and admin route documents', async () => {
  for (const [route, title] of [
    ['/', 'Susu Segar Shi Boss - Kedai Susu Segar dan Camilan di Condongcatur'],
    ['/menu', 'Menu - Susu Segar Shi Boss Condongcatur'],
    ['/cart', 'Keranjang - Kedai Susu Segar Shi Boss'],
    ['/checkout', 'Checkout - Kedai Susu Segar Shi Boss'],
    ['/payment', 'Pembayaran - Kedai Susu Segar Shi Boss'],
    ['/order', 'Status Pesanan - Kedai Susu Segar Shi Boss'],
    ['/admin', 'Dashboard Admin Shiboss'],
    ['/admin/menu', 'Manajemen Menu - Shiboss'],
    ['/admin/orders', 'Pesanan - Shiboss'],
    ['/admin/qris', 'Verifikasi QRIS - Shiboss'],
    ['/admin/login', 'Login Admin - Shiboss'],
  ]) {
    const response = await fetch(`${baseUrl}${route}`);
    assert.equal(response.status, 200, `${route} should be served`);
    assert.ok((await response.text()).includes(`<title>${title}</title>`), `${route} should serve its own Astro page`);
  }
});

test('Express keeps the health endpoint and serves the branded 404 page', async () => {
  const health = await fetch(`${baseUrl}/healthz`);
  assert.equal(health.status, 200);
  assert.equal(await health.text(), 'OK');
  const missing = await fetch(`${baseUrl}/not-a-route`);
  assert.equal(missing.status, 404);
  assert.ok((await missing.text()).includes('Halaman tidak ditemukan'));
});

test('robots.txt keeps the admin dashboard out of search engines', async () => {
  const response = await fetch(`${baseUrl}/robots.txt`);
  assert.equal(response.status, 200);
  const body = await response.text();
  assert.ok(body.includes('Disallow: /admin'));
});

test('Customer pages ship favicon and Open Graph preview assets', async () => {
  const html = await (await fetch(`${baseUrl}/`)).text();
  for (const snippet of [
    '<link rel="icon" type="image/png" sizes="32x32" href="/assets/favicon-32.png">',
    '<link rel="apple-touch-icon" sizes="180x180" href="/assets/favicon-180.png">',
    '<meta property="og:image" content="https://shiboss-project-astro.pages.dev/assets/og-shiboss.jpg">',
    '<meta property="og:image:width" content="1200">',
    '<meta name="twitter:card" content="summary_large_image">',
    '<link rel="canonical" href="https://shiboss-project-astro.pages.dev/">',
  ]) {
    assert.ok(html.includes(snippet), `home page should include ${snippet}`);
  }

  const preview = await fetch(`${baseUrl}/assets/og-shiboss.jpg`);
  assert.equal(preview.status, 200);
  assert.equal(preview.headers.get('content-type'), 'image/jpeg');

  const favicon = await fetch(`${baseUrl}/assets/favicon-32.png`);
  assert.equal(favicon.status, 200);
  assert.equal(favicon.headers.get('content-type'), 'image/png');
});

test('Admin pages use the square logo mark instead of the full lockup', async () => {
  const { readFileSync } = await import('node:fs');
  for (const file of [
    'src/layouts/AdminLayout.astro',
    'src/components/admin/AdminSidebar.tsx',
    'src/views/admin/LoginView.tsx',
  ]) {
    const source = readFileSync(file, 'utf8');
    assert.ok(source.includes('MASCOT_MARK_URL'), `${file} should import the square mark`);
    assert.ok(!source.includes('MASCOT_LOGO_URL'), `${file} should not use the wide customer logo`);
  }
});

test('Admin pages carry noindex while customer pages stay indexable', async () => {
  const admin = await (await fetch(`${baseUrl}/admin/login`)).text();
  assert.ok(admin.includes('<meta name="robots" content="noindex, nofollow">'));
  const home = await (await fetch(`${baseUrl}/`)).text();
  assert.ok(!home.includes('content="noindex'));
});

test('PUBLIC_SITE_URL produces absolute canonical and Open Graph URLs', async () => {
  const { execFileSync } = await import('node:child_process');
  const { readFileSync } = await import('node:fs');
  execFileSync(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build'], {
    cwd: process.cwd(),
    env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1', PUBLIC_SITE_URL: 'https://shiboss.example' },
    stdio: 'ignore',
  });
  const html = readFileSync('dist/menu/index.html', 'utf8');
  assert.ok(html.includes('<link rel="canonical" href="https://shiboss.example/menu">'));
  assert.ok(html.includes('<meta property="og:image" content="https://shiboss.example/assets/og-shiboss.jpg">'));

  // Rebuild without the env var so later tests and local preview use the default
  // production origin from astro.config.mjs.
  execFileSync(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build'], {
    cwd: process.cwd(),
    env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
    stdio: 'ignore',
  });
});
