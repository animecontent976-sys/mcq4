const { chromium } = require("playwright");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 768, height: 1024 } });
    await page.goto("http://127.0.0.1:8780/");
    const paths = ["01_Endocrine", "GI_Hepatobiliary_System", "Hematology", "Immunology", "Neurology",
      "Renal_Electrolytes", "Respiratory_System", "Rheumatology", "Anatomy", "Online Tests"];
    const names = ["Integrated: Endocrine", "Integrated: GI & Hepatobiliary", "Integrated: Hematology", "Integrated: Immunology",
      "Integrated: Neurology", "Integrated: Renal & Electrolytes", "Integrated: Respiratory", "Integrated: Rheumatology",
      "Anatomy", "Mixed subjects"];
    const tests = paths.map((path, i) => ({
      id: i, title: `Test ${i}`, path: [path, "Topic"], questions: [{
        id: i, text: `Question ${i}`, options: [{ text: "Yes", correct: true }, { text: "No", correct: false }],
      }],
    }));
    const file = `const TESTS_LIST = ${JSON.stringify(tests)};`;
    const importBank = () => page.evaluate(file => OrbitStore.importFile(new File([file], "corebtr_questions_banks.html")), file);
    await importBank();
    assert.deepEqual(await page.evaluate(paths => paths.map(path => OrbitImporter.subjectName(path)), paths), names);
    const before = await page.evaluate(async () => {
      const { topics } = await OrbitStore.api("/api/topics");
      const test = topics.find(t => t.subject === "Integrated: Endocrine");
      const session = await OrbitStore.api(`/api/modules/${test.id}/start`, { mode: "tutor" });
      await OrbitStore.api(`/api/sessions/${session.id}/answer`, { question_id: session.question_ids[0], selected: 0 });
      return { test, session, summary: await OrbitStore.api("/api/summary") };
    });

    // Simulate modules saved by the old importer, which discarded the original system folder.
    await page.evaluate(async () => {
      const request = indexedDB.open("orbit-qbank");
      const database = await new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      await new Promise((resolve, reject) => {
        const tx = database.transaction("modules", "readwrite");
        const cursor = tx.objectStore("modules").openCursor();
        cursor.onsuccess = () => {
          const item = cursor.result;
          if (!item) return;
          if (item.value.subject.startsWith("Integrated: ")) item.update({ ...item.value, subject: "Integrated systems" });
          item.continue();
        };
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
      database.close();
    });
    await page.reload();
    await page.locator("#test-list").waitFor();
    assert.match(await page.locator("#dashboard-tests").innerText(), /re-import your original bank files/i);
    assert.equal((await importBank()).unchanged, false, "same file is reprocessed when it has legacy system groups");
    assert.equal((await importBank()).unchanged, true, "updated bank is not needlessly reprocessed");
    await page.reload();
    await page.locator("#test-list").waitFor();
    assert.equal(await page.locator("#test-subject option").count(), names.length + 1);
    await page.selectOption("#test-subject", { label: "Integrated: Respiratory" });
    assert.equal(await page.locator("#test-list .session-row").count(), 1);
    assert.match(await page.locator("#test-list").innerText(), /Test 6/);
    const after = await page.evaluate(async id => ({
      session: await OrbitStore.api(`/api/sessions/${id}`),
      summary: await OrbitStore.api("/api/summary"),
      endocrine: await OrbitStore.api("/api/pool", { filters: { subjects: ["Integrated: Endocrine"] } }),
      respiratory: await OrbitStore.api("/api/pool", { filters: { subjects: ["Integrated: Respiratory"] } }),
    }), before.session.id);
    assert.equal(after.summary.attempted, before.summary.attempted);
    assert.equal(after.session.answered, 1);
    assert.equal(after.endocrine.count, 1);
    assert.equal(after.respiratory.count, 1);
    await page.goto("http://127.0.0.1:8780/#builder");
    await page.locator("#subjects").waitFor();
    await page.selectOption("#subjects", { label: "Integrated: Endocrine" });
    await page.waitForFunction(() => document.querySelector("#pool-count")?.textContent === "1");
    assert.match(await page.locator("#topics").innerText(), /Test 0/);
    assert.doesNotMatch(await page.locator("#topics").innerText(), /Test 6/);
    console.log("Integrated systems: per-system filters, legacy re-import and progress passed");
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
