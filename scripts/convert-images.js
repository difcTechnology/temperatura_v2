import fs from 'fs/promises';
import path from 'path';
import sharp from 'sharp';

const assetsDir = path.join(process.cwd(), 'assets');
const files = ['diagrama-flujo.svg', 'mockup-ui.svg', 'ejecucion.svg'];

async function convert() {
  await fs.mkdir(assetsDir, { recursive: true });
  for (const file of files) {
    const inPath = path.join(assetsDir, file);
    const outPath = path.join(assetsDir, file.replace(/\.svg$/, '.png'));
    try {
      const svg = await fs.readFile(inPath);
      // Render base PNG (keep existing name)
      const pngBuffer = await sharp(svg).png({ compressionLevel: 9, adaptiveFiltering: true }).toBuffer();
      await fs.writeFile(outPath, pngBuffer);
      console.log(`Converted ${file} -> ${path.basename(outPath)}`);

      // Create @2x version by doubling rendered dimensions (keep compatibility)
      const meta = await sharp(pngBuffer).metadata();
      if (meta.width && meta.height) {
        const out2x = outPath.replace(/\.png$/, '@2x.png');
        await sharp(pngBuffer).resize(meta.width * 2, meta.height * 2).png({ compressionLevel: 9 }).toFile(out2x);
        console.log(`Converted ${file} -> ${path.basename(out2x)}`);
      }

      // Additionally generate optimized width-specific PNGs for responsive srcset
      const widths = [800, 1600];
      for (const w of widths) {
        const outW = outPath.replace(/\.png$/, `-${w}.png`);
        await sharp(svg).resize({ width: w }).png({ compressionLevel: 9, adaptiveFiltering: true }).toFile(outW);
        console.log(`Converted ${file} -> ${path.basename(outW)}`);
      }
    } catch (e) {
      console.error(`Error converting ${file}:`, e.message);
    }
  }
}

convert();
