const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 768, height: 1024 } });
    const errors = [], requests = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    // Simulate the iPad app's HTTP address and a server that shares only one file.
    await page.route("http://10.213.224.73:50599/**", async route => {
      requests.push(route.request().url());
      if (new URL(route.request().url()).pathname === "/")
        await route.fulfill({ contentType: "text/html", body: fs.readFileSync("orbit-local.html") });
      else await route.abort();
    });
    await page.goto("http://10.213.224.73:50599/");
    await page.getByText("Your library is ready to fill").waitFor();
    assert.equal(await page.locator(".sidebar").evaluate(el => getComputedStyle(el).position), "fixed");
    await page.evaluate(async () => {
      const tests = [{ id: 1, title: "Local test", path: ["Anatomy"], questions: [{
        id: 1, text: "Example question", options: [{ text: "Yes", correct: true }, { text: "No", correct: false }],
      }] }];
      await OrbitStore.importFile(new File([`const TESTS_LIST = ${JSON.stringify(tests)};`], "marrow_qb.html"));
    });
    await page.reload();
    await page.getByRole("button", { name: "Exam mode: Local test" }).click();
    await page.locator(".question-stem").waitFor();
    assert.match(await page.locator(".page-heading").innerText(), /Exam mode/);
    await page.locator('[data-action="option"]').first().click();
    await page.waitForFunction(() => document.querySelector(".option").getAttribute("aria-pressed") === "true");
    const session = await page.evaluate(() => OrbitStore.api(`/api/sessions/${location.hash.split("/")[1]}`));
    assert.equal(session.answered, 1);
    await page.reload();
    await page.locator(".question-stem").waitFor();
    assert.equal(await page.locator(".option").first().getAttribute("aria-pressed"), "true");
    assert.ok(requests.every(url => new URL(url).pathname === "/"), `Unexpected asset requests: ${requests}`);
    assert.deepEqual(errors, []);
    console.log("Single-file local app: styles, import, exam mode and persistence passed on HTTP LAN origin");
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
