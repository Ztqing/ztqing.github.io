/* Real Chrome regression tests. Build first, then run:
 * node scripts/check-navigation.cjs [_site] [report-directory]
 * Set CHROME_BIN to override the Chrome executable. No npm dependencies.
 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const http = require("node:http");
const { spawn } = require("node:child_process");
const { setTimeout: delay } = require("node:timers/promises");

const root = path.resolve(process.argv[2] || "_site");
const out = path.resolve(process.argv[3] || ".workbuddy/outputs/navigation");
const results = [];
let socket, chrome, server, sequence = 0;
const pending = new Map();
const errors = [];
let chromeStderr = "";

function rejectPending(error) {
  for (const entry of pending.values()) { clearTimeout(entry.timer); entry.reject(error); }
  pending.clear();
}
function saveResults() {
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, "results.json"), JSON.stringify(results, null, 2));
}

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++sequence;
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(`CDP timeout: ${method}`)); }, 15000);
    pending.set(id, { resolve, reject, timer });
    socket.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const response = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (response.exceptionDetails) throw new Error(JSON.stringify(response.exceptionDetails));
  return response.result.value;
}
async function until(expression) {
  for (let i = 0; i < 100; i++) {
    if (await evaluate(expression)) return;
    await delay(50);
  }
  throw new Error(`Condition not met: ${expression}`);
}
async function settle() {
  let previous = -1, stable = 0;
  for (let i = 0; i < 100; i++) {
    await delay(50);
    const y = await evaluate("scrollY");
    stable = Math.abs(y - previous) < 1 ? stable + 1 : 0;
    if (stable >= 4) return;
    previous = y;
  }
  throw new Error("Scroll did not settle");
}
async function click(selector) {
  const point = await evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) throw new Error('Missing link'); const r = el.getBoundingClientRect(); if (!r.width || !r.height) throw new Error('Hidden link'); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", button: "left", clickCount: 1, ...point });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", button: "left", clickCount: 1, ...point });
}
async function test(name, run) {
  try { await run(); results.push({ name, passed: true }); console.log(`PASS ${name}`); }
  catch (error) { results.push({ name, passed: false, error: error.message }); console.log(`FAIL ${name}: ${error.message}`); }
}
async function screenshot(name) {
  const image = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(path.join(out, name), Buffer.from(image.data, "base64"));
}

async function main() {
  fs.mkdirSync(out, { recursive: true });
  server = http.createServer((request, response) => {
    let file = path.resolve(root, "." + decodeURIComponent(new URL(request.url, "http://localhost").pathname));
    if (!file.startsWith(root + path.sep) && file !== root) { response.writeHead(403).end(); return; }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
    if (!fs.existsSync(file)) { response.writeHead(404).end(); return; }
    const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png" };
    response.setHeader("Content-Type", types[path.extname(file)] || "application/octet-stream");
    fs.createReadStream(file).pipe(response);
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "ztqing-navigation-"));
  const chromeArgs = ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--disable-extensions", "about:blank"];
  chrome = spawn(process.env.CHROME_BIN || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", chromeArgs);
  chrome.on("exit", (code, signal) => rejectPending(new Error(`Chrome exited: ${code ?? signal}\n${chromeStderr}`)));
  const endpoint = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Chrome startup timed out")), 15000);
    chrome.on("error", error => { clearTimeout(timer); reject(error); });
    chrome.on("exit", code => { clearTimeout(timer); reject(new Error(`Chrome exited: ${code}`)); });
    chrome.stderr.on("data", data => {
      chromeStderr = (chromeStderr + data.toString()).slice(-12000);
      const match = chromeStderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match) { clearTimeout(timer); resolve(new URL(match[1]).origin.replace("ws:", "http:")); }
    });
  });
  const targets = await (await fetch(endpoint + "/json/list")).json();
  socket = new WebSocket(targets.find(target => target.type === "page").webSocketDebuggerUrl);
  socket.addEventListener("message", event => {
    const message = JSON.parse(event.data);
    if (message.method === "Runtime.exceptionThrown") errors.push(message.params.exceptionDetails.text);
    const entry = pending.get(message.id);
    if (!entry) return;
    clearTimeout(entry.timer); pending.delete(message.id);
    message.error ? entry.reject(new Error(message.error.message)) : entry.resolve(message.result);
  });
  socket.addEventListener("close", event => rejectPending(new Error(`CDP connection closed: ${event.code} ${event.reason}\n${chromeStderr}`)));
  socket.addEventListener("error", () => rejectPending(new Error(`CDP connection error\n${chromeStderr}`)));
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("CDP connection timed out")), 15000);
    socket.addEventListener("open", () => { clearTimeout(timer); resolve(); }, { once: true });
    socket.addEventListener("error", () => { clearTimeout(timer); reject(new Error(`CDP connection failed\n${chromeStderr}`)); }, { once: true });
    socket.addEventListener("close", () => { clearTimeout(timer); reject(new Error(`CDP connection closed before opening\n${chromeStderr}`)); }, { once: true });
  });
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `window.listenerCounts = {}; ['addEventListener', 'removeEventListener'].forEach((method, index) => { const original = EventTarget.prototype[method]; EventTarget.prototype[method] = function(type, handler, options) { if ((this === window && type === 'resize') || (this === document && ['click', 'keydown'].includes(type))) window.listenerCounts[type] = (window.listenerCounts[type] || 0) + (index ? -1 : 1); return original.call(this, type, handler, options); }; });` });

  async function navigate(route, hash = "") {
    await send("Page.navigate", { url: base + route + hash });
    await until(`location.pathname === ${JSON.stringify(route)} && document.readyState === 'complete' && !!document.querySelector('#site-nav')`);
    await settle();
  }
  async function viewport(width, height) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 900 });
    await delay(100);
  }
  async function openMenu() {
    if (await evaluate("document.querySelector('.hidden-links').classList.contains('hidden')")) await click(".masthead__menu-toggle");
  }
  const sections = ["about", "news", "publications", "honors", "competitions", "education"];
  for (const route of ["/", "/zh/"]) {
    for (const width of [1280, 375]) {
      await viewport(width, 900);
      await navigate(route);
      await test(`${route} ${width}: home URL`, async () => {
        assert.equal(await evaluate("document.querySelector('.masthead__menu-home-item a').getAttribute('href')"), route);
      });
      if (width < 900) {
        await test(`${route} mobile: open, close and Escape`, async () => {
          await click(".masthead__menu-toggle");
          assert.equal(await evaluate("document.querySelector('.masthead__menu-toggle').getAttribute('aria-expanded')"), "true");
          assert.equal(await evaluate("getComputedStyle(document.querySelector('.hidden-links .masthead__menu-home-item')).display"), "block");
          await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape" });
          assert.equal(await evaluate("document.querySelector('.masthead__menu-toggle').getAttribute('aria-expanded')"), "false");
          await click(".masthead__menu-toggle"); await click(".masthead__menu-toggle");
          assert.equal(await evaluate("document.querySelector('.masthead__menu-toggle').getAttribute('aria-expanded')"), "false");
        });
      }
      for (const id of sections) await test(`${route} ${width}: #${id} heading visible`, async () => {
        if (width < 900) await openMenu();
        await click(`${width < 900 ? '.hidden-links' : '.visible-links'} a[href$="#${id}"]`);
        await settle();
        const geometry = await evaluate(`(() => { const anchor = document.getElementById('${id}'); const heading = anchor.nextElementSibling || anchor.parentElement.nextElementSibling; return { hash: location.hash, tag: heading.tagName, heading: heading.getBoundingClientRect().top, bar: document.querySelector('.masthead').getBoundingClientRect().bottom }; })()`);
        assert.equal(geometry.tag, "H1");
        assert.equal(geometry.hash, "#" + id);
        assert.ok(geometry.heading >= geometry.bar + 6, JSON.stringify(geometry));
        if (width < 900) assert.ok(await evaluate("document.querySelector('.hidden-links').classList.contains('hidden')"));
      });
      await test(`${route} ${width}: home returns to top`, async () => {
        if (width < 900) await openMenu();
        await click(".masthead__menu-home-item a");
        await until("!location.hash"); await settle();
        assert.equal(await evaluate("scrollY"), 0);
      });
      if (width === 375 && route === "/zh/") {
        await openMenu(); await screenshot("mobile-menu.png");
        await viewport(375, 320);
        await test("short screen: last menu item accessible", async () => {
          await openMenu();
          const geometry = await evaluate("(() => { const el = document.querySelector('.hidden-links'); return { bottom: el.getBoundingClientRect().bottom, height: innerHeight, overflow: getComputedStyle(el).overflowY }; })()");
          assert.ok(geometry.bottom <= geometry.height && ["auto", "scroll"].includes(geometry.overflow), JSON.stringify(geometry));
        });
        await viewport(899, 900); await viewport(900, 900); await viewport(375, 900);
        await test("resize: no lost or duplicated navigation items", async () => assert.equal(await evaluate("document.querySelectorAll('.hidden-links [data-nav-order]').length"), 7));
      }
    }
  }
  await viewport(1280, 900);
  await navigate("/", "#news");
  const baselineListeners = await evaluate("JSON.stringify(listenerCounts)");
  await test("language switch and Back/Forward restore matching content", async () => {
    await click("[data-language-switch]");
    await until("document.documentElement.lang === 'zh-CN'"); await settle();
    assert.equal(await evaluate("location.hash"), "#news");
    await evaluate("history.back()"); await until("location.pathname === '/'");
    await until("document.documentElement.lang === 'en'");
    await evaluate("history.forward()"); await until("document.documentElement.lang === 'zh-CN'");
    assert.equal(await evaluate("location.pathname"), "/zh/");
  });
  await test("language switch: metadata and listener lifecycle", async () => {
    await click("[data-language-switch]"); await until("document.documentElement.lang === 'en'");
    await click("[data-language-switch]"); await until("document.documentElement.lang === 'zh-CN'");
    assert.equal(await evaluate("document.querySelector('link[rel=canonical]').getAttribute('href')"), "https://ztqing.github.io/zh/");
    assert.equal(await evaluate("document.querySelector('meta[property=\"og:locale\"]').content"), "zh_CN");
    assert.equal(await evaluate("JSON.stringify(listenerCounts)"), baselineListeners);
  });
  await navigate("/", "#news");
  await click("[data-language-switch]"); await until("document.documentElement.lang === 'zh-CN'");
  await test("hash-only Back does not refetch or jump to another section", async () => {
    await click('.visible-links a[href$="#publications"]'); await settle();
    await evaluate("window.fetchCount = 0; window.originalFetch = fetch; window.fetch = (...args) => { fetchCount++; return originalFetch(...args); }; history.back()");
    await until("location.hash === '#news'"); await settle();
    assert.equal(await evaluate("fetchCount"), 0);
  });
  await test("Back while a language request is pending ignores stale content", async () => {
    await evaluate("window.fetch = (...args) => new Promise(resolve => setTimeout(resolve, 350)).then(() => originalFetch(...args));");
    await click("[data-language-switch]");
    await evaluate("history.back()");
    await until("location.pathname === '/'"); await delay(700);
    assert.equal(await evaluate("document.documentElement.lang"), "en");
    assert.equal(await evaluate("location.pathname"), "/");
  });
  await navigate("/zh/", "#about"); await screenshot("desktop-about.png");
  await test("runtime: no uncaught JavaScript exceptions", async () => assert.deepEqual(errors, []));
  console.log(`${results.filter(result => result.passed).length}/${results.length} passed; report: ${out}`);
  if (results.some(result => !result.passed)) process.exitCode = 1;
}
main().catch(error => {
  results.push({ name: "regression runner", passed: false, error: error.message });
  console.error(error); process.exitCode = 1;
}).finally(() => {
  saveResults();
  if (chromeStderr) fs.writeFileSync(path.join(out, "chrome-stderr.log"), chromeStderr);
  if (socket) socket.close();
  if (chrome) chrome.kill();
  if (server) server.close();
  for (const entry of pending.values()) clearTimeout(entry.timer);
});
