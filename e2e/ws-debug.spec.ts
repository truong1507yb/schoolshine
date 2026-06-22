import { test, expect } from "@playwright/test";

test("debug ws connection", async ({ page }) => {
  const logs: string[] = [];
  const wsConnects: number[] = [];
  page.on("console", msg => { logs.push(`[${msg.type()}] ${msg.text()}`); });
  page.on("pageerror", err => logs.push(`[pageerror] ${err.message}`));
  // Track WebSocket upgrade requests at network level
  page.on("websocket", ws => wsConnects.push(Date.now()));

  // Track localStorage token changes
  await page.addInitScript(() => {
    (window as any)._tokenChanges = [];
    const origSetItem = localStorage.setItem.bind(localStorage);
    localStorage.setItem = function(key: string, value: string) {
      if (key === 'schoolshine-auth') {
        (window as any)._tokenChanges.push(`setItem ${key} at ${Date.now()}`);
      }
      return origSetItem(key, value);
    };
  });

  // Intercept WebSocket to count connections
  await page.addInitScript(() => {
    const OrigWS = window.WebSocket;
    let wsCount = 0;
    (window as any)._wsLog = [];
    (window as any)._wsConnections = 0;
    const t0 = Date.now();
    (window.WebSocket as any) = function(this: any, url: string, protocols?: any) {
      wsCount++;
      (window as any)._wsConnections = wsCount;
      const id = wsCount;
      const ws = new OrigWS(url, protocols);
      (window as any)._wsLog.push(`${Date.now()-t0}ms [${id}] new`);
      ws.addEventListener('open', () => (window as any)._wsLog.push(`${Date.now()-t0}ms [${id}] OPEN`));
      ws.addEventListener('close', (e: CloseEvent) => (window as any)._wsLog.push(`${Date.now()-t0}ms [${id}] CLOSE ${e.code}`));
      ws.addEventListener('error', () => (window as any)._wsLog.push(`${Date.now()-t0}ms [${id}] error`));
      return ws;
    };
    Object.setPrototypeOf(window.WebSocket as any, OrigWS);
    Object.assign(window.WebSocket as any, { CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3 });
  });

  await page.goto("/login");
  await page.locator('input[type="email"]').fill("playwright@test.com");
  await page.locator('input[type="password"]').fill("testpass123");
  await page.locator("button.auth-submit").click();
  await expect(page).toHaveURL(/\/chat/, { timeout: 10000 });

  await page.locator('input[placeholder*="hội thoại"]').fill("debug session");
  await page.locator("button:has-text('+')").click();

  await page.waitForTimeout(8000);

  const badge = await page.locator(".conn-badge").textContent();
  const wsLog = await page.evaluate(() => (window as any)._wsLog as string[]);
  const totalWS = await page.evaluate(() => (window as any)._wsConnections as number);
  const tokenChanges = await page.evaluate(() => (window as any)._tokenChanges as string[]);
  console.log(`=== Token changes: ${tokenChanges?.length}`, tokenChanges?.slice(0, 5));
  const effectRuns = await page.evaluate(() => (window as any)._chatEffectRuns);
  // Compute intervals between WS connects
  const intervals = wsConnects.slice(1).map((t, i) => t - wsConnects[i]!);
  const avgInterval = intervals.length ? Math.round(intervals.reduce((a, b) => a + b, 0) / intervals.length) : 0;
  console.log("=== BADGE:", badge);
  console.log(`=== WS network events: ${wsConnects.length}, avg interval: ${avgInterval}ms`);
  console.log(`=== Total WS created: ${totalWS}`);
  console.log(`=== useChat effect runs: ${effectRuns}`);
  console.log("=== WS event log (first 40):");
  for (const entry of (wsLog ?? []).slice(0, 40)) console.log(" ", entry);
  const wsLogs = logs.filter(l => l.includes("WebSocket"));
  const otherLogs = logs.filter(l => !l.includes("WebSocket"));
  console.log(`=== WebSocket warnings: ${wsLogs.length}`);
  console.log("=== WS logs:");
  for (const log of logs.filter(l => l.includes("[WS]"))) console.log(log);
  console.log("=== Other logs (first 20):");
  for (const log of otherLogs.slice(0, 20)) console.log(log);
});
