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

const img = (seed: string, n = 1) =>
  Array.from({ length: n }, (_, i) => `https://picsum.photos/seed/${seed}-${i}/800/800`);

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

  const catNames = ['Electronics', 'Fashion', 'Home & Kitchen', 'Books', 'Sports'];
  const cats = await Category.create(catNames.map((name) => ({ name, slug: slugify(name) })));
  const [electronics, fashion, home, books, sports] = cats;
  const mobiles = await Category.create({ name: 'Mobiles', slug: 'mobiles', parent: electronics._id });
  const audio = await Category.create({ name: 'Audio', slug: 'audio', parent: electronics._id });

  const brandNames = ['Pixelon', 'SoundCore', 'Everlane', 'HomeCraft', 'PageTurn', 'FlexFit'];
  const brands = await Brand.create(brandNames.map((name) => ({ name, slug: slugify(name) })));
  const [pixelon, soundcore, everlane, homecraft, pageturn, flexfit] = brands;

  type Spec = {
    name: string; desc: string; store: typeof store1; cat: (typeof cats)[number]; brand?: (typeof brands)[number];
    price: number; mrp: number; stock: number; tags: string[]; variants?: boolean;
  };
  const specs: Spec[] = [
    { name: 'Pixelon P9 Smartphone', desc: 'Flagship 6.7" AMOLED phone with a 50MP triple camera, 5000mAh battery and blazing fast charging.', store: store1, cat: mobiles, brand: pixelon, price: 49999, mrp: 54999, stock: 40, tags: ['phone', 'smartphone', '5g'], variants: true },
    { name: 'Pixelon P9 Lite', desc: 'The everyday champion — 90Hz display, two-day battery and clean software.', store: store1, cat: mobiles, brand: pixelon, price: 21999, mrp: 24999, stock: 60, tags: ['phone', 'smartphone'], variants: true },
    { name: 'SoundCore Pulse ANC Headphones', desc: 'Over-ear active noise cancelling headphones with 40h battery and multipoint pairing.', store: store1, cat: audio, brand: soundcore, price: 6999, mrp: 9999, stock: 80, tags: ['headphones', 'audio', 'anc'] },
    { name: 'SoundCore Buds Mini', desc: 'Feather-light true wireless earbuds with punchy bass and wireless charging.', store: store1, cat: audio, brand: soundcore, price: 2499, mrp: 3999, stock: 120, tags: ['earbuds', 'audio'] },
    { name: 'Pixelon SmartWatch S2', desc: 'AMOLED always-on display, SpO2 and 14-day battery in a titanium finish.', store: store1, cat: electronics, brand: pixelon, price: 8999, mrp: 11999, stock: 55, tags: ['watch', 'wearable'] },
    { name: 'SoundCore BoomBox 40W', desc: 'Party speaker with deep bass, RGB ring lighting and IPX7 waterproofing.', store: store1, cat: audio, brand: soundcore, price: 5499, mrp: 7999, stock: 35, tags: ['speaker', 'audio'] },
    { name: 'Everlane Oxford Shirt', desc: 'Breathable cotton oxford with a tailored fit. Wrinkle resistant for long days.', store: store2, cat: fashion, brand: everlane, price: 1799, mrp: 2499, stock: 90, tags: ['shirt', 'menswear'], variants: true },
    { name: 'Everlane Relaxed Denim', desc: 'Mid-rise relaxed jeans in stretch denim that keeps its shape.', store: store2, cat: fashion, brand: everlane, price: 2299, mrp: 3299, stock: 75, tags: ['jeans', 'denim'], variants: true },
    { name: 'FlexFit Running Shoes', desc: 'Responsive foam midsole and breathable knit upper, built for daily runs.', store: store2, cat: sports, brand: flexfit, price: 3499, mrp: 4999, stock: 65, tags: ['shoes', 'running'], variants: true },
    { name: 'FlexFit Yoga Mat Pro', desc: '6mm non-slip mat with alignment lines and carry strap.', store: store2, cat: sports, brand: flexfit, price: 1299, mrp: 1999, stock: 100, tags: ['yoga', 'fitness'] },
    { name: 'HomeCraft Cast Iron Skillet', desc: 'Pre-seasoned 26cm skillet that goes from stovetop to oven.', store: store2, cat: home, brand: homecraft, price: 1899, mrp: 2799, stock: 45, tags: ['cookware', 'kitchen'] },
    { name: 'HomeCraft Ceramic Dinner Set', desc: '18-piece hand-glazed stoneware set, dishwasher and microwave safe.', store: store2, cat: home, brand: homecraft, price: 3999, mrp: 5999, stock: 30, tags: ['dining', 'kitchen'] },
    { name: 'HomeCraft French Press', desc: 'Borosilicate glass 1L press with double filter for silky coffee.', store: store2, cat: home, brand: homecraft, price: 999, mrp: 1499, stock: 85, tags: ['coffee', 'kitchen'] },
    { name: 'PageTurn: The Silent Algorithm', desc: 'A techno-thriller about an AI that learns to disappear. Paperback, 412 pages.', store: store2, cat: books, brand: pageturn, price: 499, mrp: 699, stock: 150, tags: ['book', 'thriller'] },
    { name: 'PageTurn: Systems & Souls', desc: 'Essays on building software that lasts. Hardcover collector edition.', store: store2, cat: books, brand: pageturn, price: 899, mrp: 1199, stock: 70, tags: ['book', 'tech'] },
    { name: 'Pixelon 65W GaN Charger', desc: 'Pocket-size dual-port fast charger for phones and laptops.', store: store1, cat: electronics, brand: pixelon, price: 1999, mrp: 2999, stock: 110, tags: ['charger', 'accessories'] },
    { name: 'Pixelon PowerBank 20000', desc: '20000mAh with 22.5W fast output and airline-safe design.', store: store1, cat: electronics, brand: pixelon, price: 1699, mrp: 2499, stock: 95, tags: ['powerbank', 'accessories'] },
    { name: 'SoundCore Studio Mic', desc: 'USB condenser microphone with tap-to-mute for streams and calls.', store: store1, cat: audio, brand: soundcore, price: 4299, mrp: 5999, stock: 40, tags: ['microphone', 'streaming'] },
  ];

  let skuCounter = 1000;
  const sku = () => `VEX-${skuCounter++}`;

  for (const [i, s] of specs.entries()) {
    const withVariants = s.variants
      ? (s.cat === mobiles
          ? { attributeOptions: [
                { name: 'Color', values: ['Black', 'White'] },
                { name: 'Storage', values: ['128GB', '256GB'] },
              ],
              variants: [
                { sku: sku(), attributes: [{ name: 'Color', value: 'Black' }, { name: 'Storage', value: '128GB' }], price: s.price, mrp: s.mrp, stock: Math.floor(s.stock / 4) },
                { sku: sku(), attributes: [{ name: 'Color', value: 'Black' }, { name: 'Storage', value: '256GB' }], price: s.price + 3000, mrp: s.mrp + 3000, stock: Math.floor(s.stock / 4) },
                { sku: sku(), attributes: [{ name: 'Color', value: 'White' }, { name: 'Storage', value: '128GB' }], price: s.price, mrp: s.mrp, stock: Math.floor(s.stock / 4) },
                { sku: sku(), attributes: [{ name: 'Color', value: 'White' }, { name: 'Storage', value: '256GB' }], price: s.price + 3000, mrp: s.mrp + 3000, stock: Math.floor(s.stock / 4) },
              ] }
          : { attributeOptions: [{ name: 'Size', values: ['S', 'M', 'L', 'XL'] }],
              variants: ['S', 'M', 'L', 'XL'].map((size) => ({
                sku: sku(), attributes: [{ name: 'Size', value: size }], price: s.price, mrp: s.mrp, stock: Math.floor(s.stock / 4),
              })) })
      : { variants: [], attributeOptions: [] };

    const variantStock = withVariants.variants.reduce((sum: number, v: { stock: number }) => sum + v.stock, 0);
    await Product.create({
      name: s.name,
      slug: slugify(s.name),
      description: s.desc,
      store: s.store._id,
      category: s.cat._id,
      brand: s.brand?._id,
      images: img(slugify(s.name), 3),
      tags: s.tags,
      basePrice: s.price,
      mrp: s.mrp,
      stock: withVariants.variants.length ? variantStock : s.stock,
      sku: sku(),
      soldCount: Math.floor(Math.random() * 300) + (specs.length - i) * 5,
      ratingAvg: Math.round((3.6 + Math.random() * 1.4) * 10) / 10,
      ratingCount: Math.floor(Math.random() * 400) + 20,
      ...withVariants,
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
