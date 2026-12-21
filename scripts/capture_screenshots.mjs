import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '../picture of this project');
const BASE_URL = 'http://localhost:5173';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const CDP_PORT = 9222;

fs.mkdirSync(OUT_DIR, { recursive: true });

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForJson(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return await res.json();
    } catch {
      // Retry until Chrome CDP listens
    }
    await sleep(250);
  }
  throw new Error(`Timed out waiting for ${url}`);
}

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve);
      this.ws.addEventListener('error', reject);
    });
    this.ws.addEventListener('message', (event) => {
      const msg = JSON.parse(String(event.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    });
  }

  async send(method, params = {}) {
    await this.ready;
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(`Page eval error: ${res.exceptionDetails.text}`);
    }
    return res.result?.value;
  }

  async waitFor(fnExpr, timeoutMs = 30000, pollMs = 350) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const ok = await this.eval(`Boolean(${fnExpr})`);
      if (ok) return true;
      await sleep(pollMs);
    }
    throw new Error(`Timed out waiting for condition: ${fnExpr}`);
  }

  async goto(url) {
    await this.send('Page.navigate', { url });
    await sleep(600);
    await this.waitFor(`document.readyState === 'complete'`, 15000);
    await sleep(500);
  }

  async screenshot(filename, { fullPage = false } = {}) {
    if (fullPage) {
      const metrics = await this.send('Page.getLayoutMetrics');
      const contentHeight = Math.min(Math.ceil(metrics.cssContentSize?.height || 900), 1900);
      await this.send('Emulation.setDeviceMetricsOverride', {
        width: 1440,
        height: Math.max(900, contentHeight),
        deviceScaleFactor: 2,
        mobile: false,
      });
      await sleep(300);
    } else {
      await this.send('Emulation.setDeviceMetricsOverride', {
        width: 1440,
        height: 900,
        deviceScaleFactor: 2,
        mobile: false,
      });
      await sleep(200);
    }

    const { data } = await this.send('Page.captureScreenshot', {
      format: 'png',
      fromSurface: true,
    });
    const outPath = path.join(OUT_DIR, filename);
    fs.writeFileSync(outPath, Buffer.from(data, 'base64'));
    console.log(`Saved ${filename} (${Math.round(Buffer.from(data, 'base64').length / 1024)} KB)`);

    if (fullPage) {
      await this.send('Emulation.setDeviceMetricsOverride', {
        width: 1440,
        height: 900,
        deviceScaleFactor: 2,
        mobile: false,
      });
    }
  }

  close() {
    this.ws.close();
  }
}

async function run() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bizassist-cdp-'));
  const chrome = spawn(
    CHROME_PATH,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--disable-dev-shm-usage',
      `--user-data-dir=${tmpDir}`,
      `--remote-debugging-port=${CDP_PORT}`,
      '--window-size=1440,900',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );

  let client = null;
  try {
    const targets = await waitForJson(`http://127.0.0.1:${CDP_PORT}/json/list`, 15000);
    const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
    if (!pageTarget?.webSocketDebuggerUrl) {
      throw new Error('Could not find Chrome DevTools page target.');
    }

    client = new CdpClient(pageTarget.webSocketDebuggerUrl);
    await client.send('Page.enable');
    await client.send('Runtime.enable');
    await client.send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 900,
      deviceScaleFactor: 2,
      mobile: false,
    });

    // 1. Login page
    await client.goto(`${BASE_URL}/login`);
    await client.waitFor(`document.body.innerText.includes('Sign in to your workspace')`);
    await sleep(600);
    await client.screenshot('01_login.png');

    // 2. Register page
    await client.goto(`${BASE_URL}/register`);
    await client.waitFor(`document.body.innerText.includes('Create your business workspace')`);
    await sleep(400);
    await client.screenshot('02_register.png');

    // Authenticate cleanly via API inside browser context (no visible password typed)
    const loginOk = await client.eval(`(async () => {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: 'owner@kaverihardware.example', password: 'DemoOwner123!' }),
      });
      return res.ok;
    })()`);
    if (!loginOk) throw new Error('Demo owner login failed during screenshot capture.');

    // 3. Overview Dashboard
    await client.goto(`${BASE_URL}/overview`);
    await client.waitFor(`document.body.innerText.toLowerCase().includes('total enquiries') && document.body.innerText.toLowerCase().includes('recent customer enquiries')`);
    await sleep(900);
    await client.screenshot('03_overview.png');

    // 4. Enquiries Inbox
    await client.goto(`${BASE_URL}/enquiries`);
    await client.waitFor(`document.body.innerText.includes('PVC pipe 1 inch stock irukka')`);
    await sleep(800);
    await client.screenshot('04_enquiries.png');

    // 5. Enquiry Workbench Drawer (live AI classify + live grounded reply!)
    await client.eval(`(() => {
      const rows = Array.from(document.querySelectorAll('tbody tr'));
      const target = rows.find(r => r.innerText.includes('PVC pipe 1 inch stock irukka')) || rows[0];
      const btn = Array.from(target.querySelectorAll('button')).find(b => b.innerText.includes('Open & Reply'));
      if (btn) btn.click();
    })()`);
    await client.waitFor(`document.body.innerText.includes('Enquiry Workbench') && document.body.innerText.includes('Classify with AI')`);
    await sleep(500);

    // Click Classify with AI if not yet classified
    await client.eval(`(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Classify with AI'));
      if (btn) btn.click();
    })()`);
    await client.waitFor(`document.body.innerText.includes('AI Analysis') && document.body.innerText.includes('Verified Catalog Match')`, 40000);
    await sleep(400);

    // Click Generate AI Reply
    await client.eval(`(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Generate AI Reply'));
      if (btn) btn.click();
    })()`);
    await client.waitFor(`document.body.innerText.includes('AI draft – review before sending') && document.body.innerText.includes('Open in WhatsApp')`, 45000);
    await sleep(800);
    await client.screenshot('05_enquiry_workbench_drawer.png');

    // 6. AI Assistant RAG Chat (grounded Tanglish->English + undocumented refusal)
    await client.goto(`${BASE_URL}/ai-assistant`);
    await client.waitFor(`document.body.innerText.includes('Ask Your Business')`);
    await client.eval(`(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Same-day delivery charge evlo'));
      if (btn) btn.click();
    })()`);
    await client.waitFor(`document.body.innerText.includes('Grounded in KB')`, 35000);
    await sleep(400);

    await client.eval(`(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('helicopter roof delivery'));
      if (btn) btn.click();
    })()`);
    await client.waitFor(`document.body.innerText.includes('Not in Knowledge Base')`, 35000);
    await sleep(600);
    await client.screenshot('06_ai_assistant_rag.png');

    // 7. Knowledge Base
    await client.goto(`${BASE_URL}/knowledge`);
    await client.waitFor(`document.body.innerText.includes('Return, Exchange & Replacement Policy')`);
    await sleep(700);
    await client.screenshot('07_knowledge_base.png');

    // 8. Products Catalog
    await client.goto(`${BASE_URL}/products`);
    await client.waitFor(`document.body.innerText.includes('Finolex PVC Pipe 1 inch')`);
    await sleep(700);
    await client.screenshot('08_products.png');

    // 9. Feedback Analysis (with Recharts)
    await client.goto(`${BASE_URL}/feedback`);
    await client.waitFor(`document.body.innerText.includes('Sentiment Distribution') && document.body.innerText.includes('Recurring Themes')`);
    await sleep(1600);
    await client.screenshot('09_feedback.png');

    // 10. Marketing Studio
    await client.goto(`${BASE_URL}/marketing`);
    await client.waitFor(`document.body.innerText.toLowerCase().includes('generate promotional draft')`);
    await sleep(900);
    await client.screenshot('10_marketing_studio.png');

    // 11. SQL Analytics (with Recharts)
    await client.goto(`${BASE_URL}/analytics`);
    await client.waitFor(`document.body.innerText.includes('Enquiries by Category') && document.body.innerText.includes('Enquiries Over Time')`);
    await sleep(1600);
    await client.screenshot('11_analytics.png');

    // 12. Test & Evidence Lab
    await client.goto(`${BASE_URL}/test-evidence`);
    await client.waitFor(`document.body.innerText.toLowerCase().includes('honesty notice')`);
    await sleep(900);
    await client.screenshot('12_test_evidence.png');

    // 13. Business Settings (zero direct phone/WhatsApp numbers)
    await client.goto(`${BASE_URL}/settings`);
    await client.waitFor(`document.body.innerText.includes('Shop Profile & Policies') && document.body.innerText.includes('Team Members')`);
    await sleep(700);
    await client.screenshot('13_business_settings.png');

    // 14. Public Customer Enquiry Form
    await client.goto(`${BASE_URL}/b/kaveri-hardware`);
    await client.waitFor(`document.body.innerText.includes('Customer Enquiry Form') && document.body.innerText.includes('Kaveri Hardware')`);
    await sleep(700);
    await client.screenshot('14_public_enquiry_form.png');

    console.log(`\nAll 14 screenshots captured successfully in: ${OUT_DIR}`);
  } finally {
    if (client) client.close();
    chrome.kill('SIGTERM');
    await sleep(400);
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {
      // Ignore Windows temp file lock on exit
    }
  }
}

run().catch((err) => {
  console.error('Screenshot capture failed:', err);
  process.exit(1);
});
