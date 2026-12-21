import { chromium } from "playwright";
let b = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  }),
  p = await b.newPage();
p.on("pageerror", console.error);
await p.goto("http://localhost:5173");
await p.waitForTimeout(1300);
for (let k of process.argv.slice(2)) await p.keyboard.press(k);
await p.waitForTimeout(700);
console.log(
  await p.evaluate(() => [
    document.body.innerText.slice(0, 160),
    document.querySelector("canvas")?.width,
  ]),
);
for (let i = 1; i <= 8; i++) {
  await p.evaluate((n) => window.start(n), i);
  await p.waitForTimeout(350);
  console.log(i, (await p.locator("body").innerText()).slice(0, 45));
}
await b.close();
