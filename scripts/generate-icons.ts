import sharp from "sharp";
import { mkdirSync } from "fs";

const sizes = [192, 512];
const svg = await Bun.file("public/icons/icon.svg").text();

mkdirSync("public/icons", { recursive: true });

for (const size of sizes) {
  await sharp(Buffer.from(svg))
    .resize(size, size)
    .png()
    .toFile(`public/icons/icon-${size}.png`);
  console.log(`Generated icon-${size}.png`);
}

// Also generate apple-touch-icon (180x180)
await sharp(Buffer.from(svg))
  .resize(180, 180)
  .png()
  .toFile("public/icons/apple-touch-icon.png");
console.log("Generated apple-touch-icon.png");

console.log("All icons generated successfully.");
