import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const LOGOS_DIR = path.join(ROOT, 'Logos');
const ARTIFACT_DIR =
  'C:\\Users\\thiga\\.gemini\\antigravity\\brain\\efcbfbf0-445f-4fae-8f1c-e9bab44d8ff6';
const HERO_SRC = path.join(
  ARTIFACT_DIR,
  '.user_uploaded',
  'media_1795683226008_3aa9b09e.jpg'
);

const BRAND_OUT = path.join(ROOT, 'apps', 'marketplace', 'public', 'brand');
const BANNER_OUT = path.join(
  ROOT,
  'apps',
  'marketplace',
  'public',
  'images',
  'banners'
);
const PRODUCTS_OUT = path.join(
  ROOT,
  'apps',
  'marketplace',
  'public',
  'images',
  'products'
);
const APP_ICON_OUT = path.join(
  ROOT,
  'apps',
  'marketplace',
  'src',
  'app',
  'icon.png'
);

const PRODUCT_PHOTO_MAP = [
  { src: 'oil_filter_1795684717521.jpg', out: 'oil-filter-90915.webp' },
  { src: 'brake_pads_1795684728090.jpg', out: 'brembo-brake-pads.webp' },
  { src: 'spark_plugs_1795685111922.jpg', out: 'denso-spark-plugs.webp' },
  { src: 'shock_absorber_1795684741271.jpg', out: 'kyb-shock-absorber.webp' },
  { src: 'battery_1795684721992.jpg', out: 'amaron-battery.webp' },
  { src: 'led_bulbs_1795685135561.jpg', out: 'osram-led-h4.webp' },
  { src: 'alternator_1795685171461.jpg', out: 'toyota-alternator.webp' },
  { src: 'floor_mats_1795684734265.jpg', out: 'floor-mats-3d.webp' },
  { src: 'cabin_filter_1795684722477.jpg', out: 'denso-cabin-filter.webp' },
  { src: 'alloy_rim_1795685204840.jpg', out: 'enkei-alloy-rim.webp' },
  { src: 'tyre_ecopia_1795690216927.jpg', out: 'tyre-bridgestone-175.webp' },
  { src: 'tyre_primacy_1795690240944.jpg', out: 'tyre-michelin-215.webp' },
];

async function ensureDirs() {
  await Promise.all([
    fs.mkdir(BRAND_OUT, { recursive: true }),
    fs.mkdir(BANNER_OUT, { recursive: true }),
    fs.mkdir(PRODUCTS_OUT, { recursive: true }),
    fs.mkdir(path.dirname(APP_ICON_OUT), { recursive: true }),
  ]);
}

async function processLogos() {
  const wordmarkSrc = path.join(
    LOGOS_DIR,
    'Gemini_Generated_Image_hsywfwhsywfwhsyw.jpg'
  );
  const trimmedWordmark = await sharp(wordmarkSrc)
    .trim({ threshold: 18 })
    .resize({ height: 220, withoutEnlargement: true })
    .toBuffer();

  await sharp(trimmedWordmark)
    .webp({ quality: 90 })
    .toFile(path.join(BRAND_OUT, 'sparesell-logo.webp'));

  await sharp(trimmedWordmark)
    .png({ compressionLevel: 9 })
    .toFile(path.join(BRAND_OUT, 'sparesell-logo.png'));

  const lightIconSrc = path.join(
    LOGOS_DIR,
    'Gemini_Generated_Image_8skz528skz528skz.jpg'
  );
  const trimmedLight = await sharp(lightIconSrc)
    .trim({ threshold: 18 })
    .resize(256, 256, {
      fit: 'contain',
      background: { r: 255, g: 255, b: 255, alpha: 0 },
    })
    .toBuffer();

  await sharp(trimmedLight)
    .webp({ quality: 90 })
    .toFile(path.join(BRAND_OUT, 'sparesell-icon-light.webp'));

  await sharp(trimmedLight)
    .resize(64, 64)
    .png({ compressionLevel: 9 })
    .toFile(APP_ICON_OUT);

  const navyEmblemSrc = path.join(
    LOGOS_DIR,
    'Gemini_Generated_Image_kzi6qtkzi6qtkzi6.jpg'
  );
  const trimmedNavy = await sharp(navyEmblemSrc)
    .trim({ threshold: 18 })
    .resize(256, 256, {
      fit: 'contain',
      background: { r: 8, g: 38, b: 75, alpha: 0 },
    })
    .toBuffer();

  await sharp(trimmedNavy)
    .webp({ quality: 90 })
    .toFile(path.join(BRAND_OUT, 'sparesell-emblem-navy.webp'));

  await sharp(trimmedNavy)
    .png({ compressionLevel: 9 })
    .toFile(path.join(BRAND_OUT, 'sparesell-emblem-navy.png'));
}

async function processBanners() {
  // User uploaded Hero sports sedan + red streaks background -> WebP
  await sharp(HERO_SRC)
    .resize({ width: 1600, withoutEnlargement: true })
    .webp({ quality: 90 })
    .toFile(path.join(BANNER_OUT, 'hero-bg.webp'));

  // Studio spare parts promo kit -> 840x480 WebP
  const promoSrc = path.join(ARTIFACT_DIR, 'promo_parts_kit_1795685230196.jpg');
  await sharp(promoSrc)
    .resize(840, 480, { fit: 'cover', position: 'centre' })
    .webp({ quality: 88 })
    .toFile(path.join(BANNER_OUT, 'promo-parts-kit.webp'));
}

async function processProductPhotos() {
  for (const item of PRODUCT_PHOTO_MAP) {
    const srcPath = path.join(ARTIFACT_DIR, item.src);
    const outPath = path.join(PRODUCTS_OUT, item.out);
    await sharp(srcPath)
      .resize(640, 480, { fit: 'cover', position: 'centre' })
      .webp({ quality: 88 })
      .toFile(outPath);
  }

  // Derive compact hatchback tyre view (flipped & subtly zoomed with zero edge seam)
  const ecopiaSrc = path.join(ARTIFACT_DIR, 'tyre_ecopia_1795690216927.jpg');
  await sharp(ecopiaSrc)
    .flop()
    .resize(720, 540, { fit: 'cover', position: 'centre' })
    .extract({ left: 40, top: 30, width: 640, height: 480 })
    .webp({ quality: 88 })
    .toFile(path.join(PRODUCTS_OUT, 'tyre-dunlop-155.webp'));
}

async function main() {
  await ensureDirs();
  await processLogos();
  await processBanners();
  await processProductPhotos();
  console.log(
    'Converted SpareSell logos, Hero background, Promo kit, and 10 photorealistic product photos to WebP/PNG.'
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
