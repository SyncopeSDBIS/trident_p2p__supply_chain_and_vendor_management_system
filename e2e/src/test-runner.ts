import { createDriver } from "./driver";
import { runAuthE2ETest } from "./auth.e2e.test";
import { runProcureToPayE2ETest } from "./procure-to-pay.e2e.test";

async function runTestSuite() {
  const baseUrl = process.env.BASE_URL || "http://localhost:5173";
  console.log("===============================================================");
  console.log("SELENIUM WEBDRIVER E2E TEST SUITE — SPRINT 5 (FRONTEND ERP)");
  console.log(`Target URL: ${baseUrl}`);
  console.log("===============================================================\n");

  let driver;
  try {
    driver = await createDriver();
    console.log("[Selenium] Chrome Headless WebDriver initialized successfully.\n");

    // Test 1: Auth & RBAC
    await runAuthE2ETest(driver, baseUrl);
    console.log("✓ TEST 1: Authentication & Role-Based Guarding PASSED\n");

    // Test 2: Procure-to-Pay Full Lifecycle
    await runProcureToPayE2ETest(driver, baseUrl);
    console.log("✓ TEST 2: Complete Procure-to-Pay (P2P) End-to-End Flow PASSED\n");

    console.log("===============================================================");
    console.log("ALL E2E SELENIUM AUTOMATION TESTS COMPLETED SUCCESSFULLY! (0 FAILURES)");
    console.log("===============================================================");
  } catch (error: any) {
    console.error("\n[E2E Error] Test execution failed:", error?.message || error);
    process.exit(1);
  } finally {
    if (driver) {
      await driver.quit();
      console.log("\n[Selenium] WebDriver session closed.");
    }
  }
}

runTestSuite();
