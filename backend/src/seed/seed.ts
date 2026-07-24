/* Seeds the database with demo accounts, categories, brands, products and coupons.
   Run with: npm run seed  (safe to re-run — it wipes and recreates demo data) */
import mongoose from 'mongoose';
import { env } from '../config/env';
import { User } from '../models/User';
import { SellerStore } from '../models/SellerStore';
import { Category } from '../models/Category';
import { Brand } from '../models/Brand';
import { Product } from '../models/Product';
import { Coupon } from '../models/Coupon';
import { slugify } from '../utils/slugify';

// Topical product photos: loremflickr returns a keyword-matched image, and a distinct
// `lock` per slot keeps the set stable across reseeds. The storefront falls back to a
// neutral placeholder if any URL fails to load.
let lockCounter = 1;
const img = (keywords: string, n = 3) =>
  Array.from({ length: n }, () => `https://loremflickr.com/800/800/${encodeURIComponent(keywords)}?lock=${lockCounter++}`);

async function run() {
  await mongoose.connect(env.mongoUri);
  console.log('Connected. Clearing existing demo data...');
  await Promise.all([
    User.deleteMany({}), SellerStore.deleteMany({}), Category.deleteMany({}),
    Brand.deleteMany({}), Product.deleteMany({}), Coupon.deleteMany({}),
  ]);

  const password = 'Password@123';
  const [admin, seller1, seller2, customer] = await User.create([
    { name: 'Admin', email: 'admin@vex.local', password, role: 'admin', isEmailVerified: true },
    { name: 'Aarav Sharma', email: 'seller@vex.local', password, role: 'seller', isEmailVerified: true },
    { name: 'Meera Iyer', email: 'seller2@vex.local', password, role: 'seller', isEmailVerified: true },
    { name: 'Rohan Kumar', email: 'customer@vex.local', password, role: 'customer', isEmailVerified: true },
  ]);

  const [store1, store2] = await SellerStore.create([
    { owner: seller1._id, name: 'Nova Electronics', slug: 'nova-electronics', description: 'Phones, audio and smart gear.' },
    { owner: seller2._id, name: 'Urban Threads', slug: 'urban-threads', description: 'Everyday fashion and accessories.' },
  ]);

  const catNames = ['Electronics', 'Fashion', 'Home & Kitchen', 'Books', 'Sports', 'Beauty', 'Toys'];
  const cats = await Category.create(catNames.map((name) => ({ name, slug: slugify(name) })));
  const [electronics, fashion, home, books, sports, beauty, toys] = cats;
  const [mobiles, audio, laptops, wearables] = await Category.create([
    { name: 'Mobiles', slug: 'mobiles', parent: electronics._id },
    { name: 'Audio', slug: 'audio', parent: electronics._id },
    { name: 'Laptops', slug: 'laptops', parent: electronics._id },
    { name: 'Wearables', slug: 'wearables', parent: electronics._id },
  ]);

  const brandNames = ['Pixelon', 'SoundCore', 'Everlane', 'HomeCraft', 'PageTurn', 'FlexFit', 'Aurora', 'Lumé', 'Blockbuild', 'Trailhead'];
  const brands = await Brand.create(brandNames.map((name) => ({ name, slug: slugify(name) })));
  const [pixelon, soundcore, everlane, homecraft, pageturn, flexfit, aurora, lume, blockbuild, trailhead] = brands;

  type Spec = {
    name: string; desc: string; store: typeof store1; cat: (typeof cats)[number]; brand?: (typeof brands)[number];
    price: number; mrp: number; stock: number; tags: string[]; img: string;
    variant?: 'phone' | 'size'; sizes?: string[];
  };
  const specs: Spec[] = [
    // ---- Nova Electronics (store1) --------------------------------------
    { name: 'Pixelon P9 Smartphone', desc: 'Flagship 6.7" AMOLED phone with a 50MP triple camera, 5000mAh battery and blazing fast charging.', store: store1, cat: mobiles, brand: pixelon, price: 49999, mrp: 54999, stock: 40, tags: ['phone', 'smartphone', '5g'], img: 'smartphone', variant: 'phone' },
    { name: 'Pixelon P9 Lite', desc: 'The everyday champion — 90Hz display, two-day battery and clean software.', store: store1, cat: mobiles, brand: pixelon, price: 21999, mrp: 24999, stock: 60, tags: ['phone', 'smartphone'], img: 'smartphone,android', variant: 'phone' },
    { name: 'Pixelon Fold X', desc: 'A book-style foldable with a 7.6" inner display and flagship cameras.', store: store1, cat: mobiles, brand: pixelon, price: 89999, mrp: 99999, stock: 22, tags: ['phone', 'foldable', '5g'], img: 'foldable,smartphone', variant: 'phone' },
    { name: 'SoundCore Pulse ANC Headphones', desc: 'Over-ear active noise cancelling headphones with 40h battery and multipoint pairing.', store: store1, cat: audio, brand: soundcore, price: 6999, mrp: 9999, stock: 80, tags: ['headphones', 'audio', 'anc'], img: 'headphones' },
    { name: 'SoundCore Buds Mini', desc: 'Feather-light true wireless earbuds with punchy bass and wireless charging.', store: store1, cat: audio, brand: soundcore, price: 2499, mrp: 3999, stock: 120, tags: ['earbuds', 'audio'], img: 'earbuds,wireless' },
    { name: 'SoundCore BoomBox 40W', desc: 'Party speaker with deep bass, RGB ring lighting and IPX7 waterproofing.', store: store1, cat: audio, brand: soundcore, price: 5499, mrp: 7999, stock: 35, tags: ['speaker', 'audio'], img: 'bluetooth,speaker' },
    { name: 'SoundCore Studio Mic', desc: 'USB condenser microphone with tap-to-mute for streams and calls.', store: store1, cat: audio, brand: soundcore, price: 4299, mrp: 5999, stock: 40, tags: ['microphone', 'streaming'], img: 'microphone,studio' },
    { name: 'Pixelon SmartWatch S2', desc: 'AMOLED always-on display, SpO2 and 14-day battery in a titanium finish.', store: store1, cat: wearables, brand: pixelon, price: 8999, mrp: 11999, stock: 55, tags: ['watch', 'wearable'], img: 'smartwatch' },
    { name: 'Pixelon Fit Band 3', desc: 'Slim fitness tracker with heart-rate, sleep scoring and 20-day battery.', store: store1, cat: wearables, brand: pixelon, price: 2499, mrp: 3499, stock: 90, tags: ['fitness', 'wearable', 'band'], img: 'fitness,tracker' },
    { name: 'Aurora UltraBook 14', desc: 'A 1.2kg magnesium laptop with a 2.8K OLED screen and all-day battery.', store: store1, cat: laptops, brand: aurora, price: 84999, mrp: 94999, stock: 28, tags: ['laptop', 'ultrabook'], img: 'laptop' },
    { name: 'Aurora Gaming Laptop G7', desc: '16" 165Hz display, discrete graphics and vapor-chamber cooling.', store: store1, cat: laptops, brand: aurora, price: 119999, mrp: 134999, stock: 18, tags: ['laptop', 'gaming'], img: 'gaming,laptop' },
    { name: 'Aurora Tab S Lite', desc: '11" tablet with a laminated display and quad speakers for work and play.', store: store1, cat: electronics, brand: aurora, price: 18999, mrp: 22999, stock: 50, tags: ['tablet', 'android'], img: 'tablet' },
    { name: 'Aurora Mechanical Keyboard', desc: 'Hot-swappable 75% keyboard with south-facing RGB and PBT keycaps.', store: store1, cat: electronics, brand: aurora, price: 5999, mrp: 7999, stock: 60, tags: ['keyboard', 'mechanical'], img: 'mechanical,keyboard' },
    { name: 'Aurora Silent Wireless Mouse', desc: 'Ergonomic 4000 DPI mouse with silent clicks and USB-C fast charge.', store: store1, cat: electronics, brand: aurora, price: 1499, mrp: 2299, stock: 130, tags: ['mouse', 'accessories'], img: 'wireless,mouse' },
    { name: 'Pixelon 65W GaN Charger', desc: 'Pocket-size dual-port fast charger for phones and laptops.', store: store1, cat: electronics, brand: pixelon, price: 1999, mrp: 2999, stock: 110, tags: ['charger', 'accessories'], img: 'charger,usb' },
    { name: 'Pixelon PowerBank 20000', desc: '20000mAh with 22.5W fast output and airline-safe design.', store: store1, cat: electronics, brand: pixelon, price: 1699, mrp: 2499, stock: 95, tags: ['powerbank', 'accessories'], img: 'powerbank' },

    // ---- Urban Threads (store2) — fashion, home, lifestyle --------------
    { name: 'Everlane Oxford Shirt', desc: 'Breathable cotton oxford with a tailored fit. Wrinkle resistant for long days.', store: store2, cat: fashion, brand: everlane, price: 1799, mrp: 2499, stock: 90, tags: ['shirt', 'menswear'], img: 'oxford,shirt', variant: 'size' },
    { name: 'Everlane Relaxed Denim', desc: 'Mid-rise relaxed jeans in stretch denim that keeps its shape.', store: store2, cat: fashion, brand: everlane, price: 2299, mrp: 3299, stock: 75, tags: ['jeans', 'denim'], img: 'jeans,denim', variant: 'size' },
    { name: 'Everlane Merino Sweater', desc: 'Lightweight 100% merino crew-neck that layers under anything.', store: store2, cat: fashion, brand: everlane, price: 2799, mrp: 3999, stock: 60, tags: ['sweater', 'knitwear'], img: 'sweater,knit', variant: 'size' },
    { name: 'Everlane Canvas Backpack', desc: 'Water-resistant 20L daypack with a padded laptop sleeve.', store: store2, cat: fashion, brand: everlane, price: 2199, mrp: 2999, stock: 70, tags: ['backpack', 'bag'], img: 'backpack' },
    { name: 'Everlane Aviator Sunglasses', desc: 'Polarized UV400 lenses in a lightweight metal frame.', store: store2, cat: fashion, brand: everlane, price: 1299, mrp: 1999, stock: 85, tags: ['sunglasses', 'accessories'], img: 'sunglasses' },
    { name: 'FlexFit Running Shoes', desc: 'Responsive foam midsole and breathable knit upper, built for daily runs.', store: store2, cat: sports, brand: flexfit, price: 3499, mrp: 4999, stock: 65, tags: ['shoes', 'running'], img: 'running,shoes', variant: 'size', sizes: ['UK6', 'UK7', 'UK8', 'UK9', 'UK10'] },
    { name: 'FlexFit Yoga Mat Pro', desc: '6mm non-slip mat with alignment lines and carry strap.', store: store2, cat: sports, brand: flexfit, price: 1299, mrp: 1999, stock: 100, tags: ['yoga', 'fitness'], img: 'yoga,mat' },
    { name: 'Trailhead Adjustable Dumbbells', desc: 'A 24kg pair that dials from 2.5–24kg — a whole rack in one.', store: store2, cat: sports, brand: trailhead, price: 8999, mrp: 12999, stock: 25, tags: ['dumbbell', 'gym'], img: 'dumbbell' },
    { name: 'Trailhead 2-Person Tent', desc: 'Freestanding double-wall tent that pitches in under 5 minutes.', store: store2, cat: sports, brand: trailhead, price: 6499, mrp: 8999, stock: 30, tags: ['tent', 'camping', 'outdoor'], img: 'tent,camping' },
    { name: 'Trailhead Insulated Bottle', desc: 'Vacuum flask that keeps drinks cold 24h or hot 12h.', store: store2, cat: sports, brand: trailhead, price: 999, mrp: 1499, stock: 140, tags: ['bottle', 'outdoor'], img: 'water,bottle' },
    { name: 'HomeCraft Cast Iron Skillet', desc: 'Pre-seasoned 26cm skillet that goes from stovetop to oven.', store: store2, cat: home, brand: homecraft, price: 1899, mrp: 2799, stock: 45, tags: ['cookware', 'kitchen'], img: 'cast,iron,skillet' },
    { name: 'HomeCraft Ceramic Dinner Set', desc: '18-piece hand-glazed stoneware set, dishwasher and microwave safe.', store: store2, cat: home, brand: homecraft, price: 3999, mrp: 5999, stock: 30, tags: ['dining', 'kitchen'], img: 'dinner,plates' },
    { name: 'HomeCraft French Press', desc: 'Borosilicate glass 1L press with double filter for silky coffee.', store: store2, cat: home, brand: homecraft, price: 999, mrp: 1499, stock: 85, tags: ['coffee', 'kitchen'], img: 'french,press,coffee' },
    { name: 'HomeCraft Countertop Blender', desc: '1000W blender with a 1.5L glass jar and pulse smoothie mode.', store: store2, cat: home, brand: homecraft, price: 3299, mrp: 4799, stock: 40, tags: ['blender', 'kitchen'], img: 'blender' },
    { name: 'HomeCraft Oak Desk Lamp', desc: 'Dimmable LED lamp with a warm-to-cool range and USB port.', store: store2, cat: home, brand: homecraft, price: 1599, mrp: 2299, stock: 65, tags: ['lamp', 'lighting', 'home'], img: 'desk,lamp' },
    { name: 'HomeCraft Scented Candle Set', desc: 'Trio of soy candles — sandalwood, vanilla and sea salt.', store: store2, cat: home, brand: homecraft, price: 1199, mrp: 1799, stock: 110, tags: ['candle', 'home', 'decor'], img: 'scented,candle' },

    // ---- Beauty --------------------------------------------------------
    { name: 'Lumé Vitamin C Serum', desc: 'Brightening 15% vitamin C serum with hyaluronic acid, 30ml.', store: store2, cat: beauty, brand: lume, price: 899, mrp: 1299, stock: 120, tags: ['skincare', 'serum', 'beauty'], img: 'skincare,serum' },
    { name: 'Lumé Matte Lipstick', desc: 'Long-wear velvet matte lipstick that never dries out. Shade: Rosewood.', store: store2, cat: beauty, brand: lume, price: 649, mrp: 999, stock: 150, tags: ['lipstick', 'makeup', 'beauty'], img: 'lipstick' },
    { name: 'Lumé Eau de Parfum', desc: 'A warm amber-and-bergamot fragrance in a 50ml bottle.', store: store2, cat: beauty, brand: lume, price: 2499, mrp: 3499, stock: 60, tags: ['perfume', 'fragrance', 'beauty'], img: 'perfume,bottle' },

    // ---- Toys ----------------------------------------------------------
    { name: 'Blockbuild City Builder 1200', desc: '1200-piece construction set to build a modular city block. Ages 8+.', store: store2, cat: toys, brand: blockbuild, price: 3499, mrp: 4999, stock: 45, tags: ['blocks', 'toys', 'kids'], img: 'building,blocks,toy' },
    { name: 'Blockbuild RC Rally Car', desc: '1:16 remote-control car with a 2.4GHz controller and 30-min runtime.', store: store2, cat: toys, brand: blockbuild, price: 2299, mrp: 3299, stock: 55, tags: ['rc', 'car', 'toys'], img: 'remote,control,car,toy' },
    { name: 'Blockbuild Wooden Board Game', desc: 'A strategy tile game for 2–4 players in a keepsake wooden box.', store: store2, cat: toys, brand: blockbuild, price: 1499, mrp: 2199, stock: 70, tags: ['board game', 'toys', 'family'], img: 'board,game' },

    // ---- Books ---------------------------------------------------------
    { name: 'PageTurn: The Silent Algorithm', desc: 'A techno-thriller about an AI that learns to disappear. Paperback, 412 pages.', store: store2, cat: books, brand: pageturn, price: 499, mrp: 699, stock: 150, tags: ['book', 'thriller'], img: 'book,novel' },
    { name: 'PageTurn: Systems & Souls', desc: 'Essays on building software that lasts. Hardcover collector edition.', store: store2, cat: books, brand: pageturn, price: 899, mrp: 1199, stock: 70, tags: ['book', 'tech'], img: 'hardcover,book' },
    { name: 'PageTurn: The Garden Almanac', desc: 'A beautifully illustrated season-by-season guide to home gardening.', store: store2, cat: books, brand: pageturn, price: 699, mrp: 999, stock: 90, tags: ['book', 'gardening'], img: 'book,reading' },
  ];

  let skuCounter = 1000;
  const sku = () => `VEX-${skuCounter++}`;

  for (const [i, s] of specs.entries()) {
    let attributeOptions: { name: string; values: string[] }[] = [];
    let variants: { sku: string; attributes: { name: string; value: string }[]; price: number; mrp: number; stock: number }[] = [];

    if (s.variant === 'phone') {
      attributeOptions = [
        { name: 'Color', values: ['Black', 'White'] },
        { name: 'Storage', values: ['128GB', '256GB'] },
      ];
      const per = Math.floor(s.stock / 4);
      for (const color of ['Black', 'White']) {
        for (const [si, storage] of ['128GB', '256GB'].entries()) {
          variants.push({
            sku: sku(),
            attributes: [{ name: 'Color', value: color }, { name: 'Storage', value: storage }],
            price: s.price + si * 3000, mrp: s.mrp + si * 3000, stock: per,
          });
        }
      }
    } else if (s.variant === 'size') {
      const sizes = s.sizes ?? ['S', 'M', 'L', 'XL'];
      attributeOptions = [{ name: 'Size', values: sizes }];
      const per = Math.floor(s.stock / sizes.length);
      variants = sizes.map((size) => ({
        sku: sku(), attributes: [{ name: 'Size', value: size }], price: s.price, mrp: s.mrp, stock: per,
      }));
    }

    const variantStock = variants.reduce((sum, v) => sum + v.stock, 0);
    await Product.create({
      name: s.name,
      slug: slugify(s.name),
      description: s.desc,
      store: s.store._id,
      category: s.cat._id,
      brand: s.brand?._id,
      images: img(s.img, 3),
      tags: s.tags,
      basePrice: s.price,
      mrp: s.mrp,
      stock: variants.length ? variantStock : s.stock,
      sku: sku(),
      soldCount: Math.floor(Math.random() * 300) + (specs.length - i) * 5,
      ratingAvg: Math.round((3.6 + Math.random() * 1.4) * 10) / 10,
      ratingCount: Math.floor(Math.random() * 400) + 20,
      variants,
      attributeOptions,
    });
  }

  await Coupon.create([
    { code: 'WELCOME10', type: 'percent', value: 10, minCartValue: 999, maxDiscount: 500, usageLimit: 10000, perUserLimit: 1, expiresAt: new Date(Date.now() + 90 * 24 * 3600 * 1000), scope: 'platform' },
    { code: 'FLAT200', type: 'flat', value: 200, minCartValue: 1999, usageLimit: 5000, perUserLimit: 3, expiresAt: new Date(Date.now() + 60 * 24 * 3600 * 1000), scope: 'platform' },
    { code: 'MEGA25', type: 'percent', value: 25, minCartValue: 4999, maxDiscount: 2000, usageLimit: 1000, perUserLimit: 1, expiresAt: new Date(Date.now() + 30 * 24 * 3600 * 1000), scope: 'platform' },
  ]);

  console.log('Seed complete.');
  console.log('  Admin:    admin@vex.local    / Password@123');
  console.log('  Seller:   seller@vex.local   / Password@123');
  console.log('  Seller 2: seller2@vex.local  / Password@123');
  console.log('  Customer: customer@vex.local / Password@123');
  await mongoose.disconnect();
}

run().catch((e) => { console.error(e); process.exit(1); });
