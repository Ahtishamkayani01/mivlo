// Generates the PNG app icons from src/app/icon.svg (run: node scripts-make-icons.mjs)
import sharp from "sharp";
import { readFileSync } from "node:fs";

const svg = readFileSync("src/app/icon.svg");
// full-bleed version for iOS / maskable icons (iOS rounds the corners itself)
const square = Buffer.from(
  svg.toString().replace('rx="18"', 'rx="0"'),
);

await sharp(svg, { density: 512 }).resize(32, 32).png().toFile("src/app/icon.png");
await sharp(square, { density: 512 }).resize(180, 180).png().toFile("src/app/apple-icon.png");
await sharp(svg, { density: 512 }).resize(192, 192).png().toFile("public/icons/icon-192.png");
await sharp(svg, { density: 512 }).resize(512, 512).png().toFile("public/icons/icon-512.png");
await sharp(square, { density: 512 }).resize(512, 512).png().toFile("public/icons/maskable-512.png");
console.log("icons written");
