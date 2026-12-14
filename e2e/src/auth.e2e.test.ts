import { WebDriver, By, until } from "selenium-webdriver";

export async function runAuthE2ETest(driver: WebDriver, baseUrl: string): Promise<boolean> {
  console.log("[E2E Auth] Starting Authentication & RBAC Test...");
  await driver.get(`${baseUrl}/login`);

  // Wait for login card
  const title = await driver.wait(
    until.elementLocated(By.xpath("//h1[contains(text(), 'SupplyChain ERP')]")),
    5000
  );
  if (!title) throw new Error("Login page did not render SupplyChain ERP header");

  // Fill in credentials
  const usernameInput = await driver.findElement(
    By.xpath("//input[@placeholder='e.g. admin or achizitor']")
  );
  await usernameInput.clear();
  await usernameInput.sendKeys("admin");

  const passwordInput = await driver.findElement(By.xpath("//input[@type='password']"));
  await passwordInput.clear();
  await passwordInput.sendKeys("admin123");

  // Click submit
  const submitButton = await driver.findElement(By.xpath("//button[@type='submit']"));
  await submitButton.click();

  // Wait for redirect to /procurement/orders
  await driver.wait(until.urlContains("/procurement/orders"), 5000);
  console.log("[E2E Auth] Successfully authenticated and navigated to /procurement/orders");

  return true;
}
