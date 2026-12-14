// Downloads curated Unsplash photos locally for the storefront.
// Unsplash license permits free commercial use. Failures fall back to /images/fallback.svg
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = {
  products: join(root, 'public/images/products'),
  hero: join(root, 'public/images/hero'),
  categories: join(root, 'public/images/categories'),
}
for (const d of Object.values(OUT)) mkdirSync(d, { recursive: true })

// key -> unsplash photo id (images.unsplash.com/photo-<id>)
const MANIFEST = {
  // electronics
  'headphones-1': '1505740420928-5e560c06d30e',
  'headphones-2': '1546435770-a3e426bf472b',
  'earbuds': '1590658268037-6bf12165a8df',
  'speaker': '1545454675-3531b543be5d',
  'smartwatch': '1523275335684-37898b6baf30',
  'watch-2': '1524805444758-089113d48a6d',
  'laptop': '1496181133206-80ce9b88a853',
  'laptop-2': '1541807084-5c52b6b3adef',
  'macbook': '1517336714731-489689fd1ca8',
  'phone': '1511707171634-5f897ff02aa9',
  'phone-2': '1592750475338-74b7b21085ab',
  'phone-hand': '1580910051074-3eb694886505',
  'tablet': '1544244015-0df4b3ffc6b0',
  'camera': '1526170375885-4d8ecf77b99f',
  'keyboard': '1587829741301-dc798b83add3',
  'mouse': '1527864550417-7fd91fc51a46',
  'monitor': '1527443224154-c4a3942d3acf',
  'powerbank': '1609091839311-d5365f9ff1c5',
  'charger': '1583863788434-e58a36330cf0',
  'drone': '1473968512647-3e447244af8f',
  'gaming-mouse': '1615663245857-ac93bb7c39e7',
  // fashion — men
  'tshirt': '1521572163474-6864f9cf17ab',
  'tshirt-2': '1576566588028-4147f3842f27',
  'jeans': '1542272604-787c3835535d',
  'jacket': '1551028719-00167b16eac5',
  'shirt': '1596755094514-f87e34085b2c',
  'hoodie': '1556821840-3a63f95609a7',
  'kurta': '1610030469983-98e550d6193c',
  'sherwani': '1614252369475-531eba835eb1',
  'blazer': '1507679799987-c73779587ccf',
  'polo': '1620012253295-c15cc3e65df4',
  // fashion — women
  'dress': '1595777457583-95e059d581b8',
  'saree': '1617627143750-d86bc21e42bb',
  'kurti': '1610652492500-ded49ceeb378',
  'heels': '1543163521-1bf539c55dd2',
  'flats': '1595341888016-a392ef81b7de',
  'sneakers-w': '1549298916-b41d501d3772',
  'handbag': '1584917865442-de89df76afd3',
  'tote': '1548036328-c9fa89d128fa',
  'backpack': '1553062407-98eeb64c6a62',
  'wallet': '1627123424574-724758594e93',
  'sunglasses': '1572635196237-14b3f281503f',
  'sunglasses-2': '1511499767150-a48a237f0083',
  'watch-w': '1524592094714-0f0654e20314',
  'jewelry-ring': '1515562141207-7a88fb7ce338',
  'earrings': '1535632066927-ab7c9ab60908',
  'necklace': '1599643478518-a784e5dc4c8f',
  'bracelet': '1611591437281-460bfbe1220a',
  // beauty
  'perfume': '1541643600914-78b084683601',
  'perfume-2': '1594035910387-fea47794261f',
  'skincare': '1556228720-195a672e8a03',
  'serum': '1620916566398-39f1143ab7be',
  'lipstick': '1586495777744-4413f21062fa',
  'makeup': '1596462502278-27bfdc403348',
  'moisturizer': '1571781926291-c477ebfd024b',
  'shampoo': '1608248543803-ba4f8c70ae0b',
  'facewash': '1556228578-8c89e6adf883',
  'sunscreen': '1556228453-efd6c1ff04f6',
  // home & living
  'chair': '1592078615290-033ee584e267',
  'sofa': '1555041469-a586c61ea9bc',
  'lamp': '1507473885765-e6ed057f782c',
  'bedset': '1522771739844-6a9f6d5f14af',
  'cushion': '1584100936595-c0654b55a2e2',
  'curtain': '1513694203232-719a280e022f',
  'vase': '1578500494198-246f612d3b3d',
  'dinner-set': '1610701596007-11502861dcfa',
  'cookware': '1556911220-bff31c812dba',
  'coffee-mug': '1514228742587-6b1558fccc3d',
  'blanket': '1522771739844-6a9f6d5f14af',
  'storage': '1586023492125-27b2c045efd7',
  'plant': '1485955900006-10f4d324d411',
  'mirror': '1615873968403-89e068629265',
  'rug': '1600166898405-da9535204843',
  'clock': '1563861826100-9cb868fdbe1c',
  'frames': '1513519245088-0e12902e5a38',
  // grocery
  'rice': '1586201375761-83865001e31c',
  'spices': '1596040033229-a9821ebd058d',
  'honey': '1587049352846-4a222e784d38',
  'tea': '1564890369478-c89ca6d9cde9',
  'coffee': '1447933601403-0c6688de566e',
  'olive-oil': '1474979266404-7eaacbcd87c5',
  'atta': '1574323347407-f5e1ad6d020b',
  'cookies': '1499636136210-6f4ee915583e',
  'chocolate': '1549007994-cb92caebd54b',
  'fruits': '1610832958200-a0119f36f30d',
  'bananas': '1571771894821-ce9b6c11b08e',
  'apples': '1560806887-1e4cd0b6cbd6',
  'oranges': '1547514701-42782101795e',
  'mango': '1553279768-865429fa0078',
  'grapes': '1537640538966-79f369143f8f',
  'strawberry': '1464965911861-746a04b4bca6',
  'tomato': '1592924357228-91a4daadcfea',
  'onion': '1508747703725-719777637510',
  'garlic': '1540148426945-6f22c705cf21',
  'ginger': '1615485500704-8e990f9900f7',
  'carrot': '1598170845058-32b9d6a5da37',
  'potato': '1518977676601-b53f82aba655',
  'cucumber': '1604977042946-1eecc30f269e',
  'capsicum': '1563565375-f3fdfdbefa83',
  'broccoli': '1459411552884-841db9b3cc2a',
  'avocado': '1523049673857-eb18f1d7b578',
  'nuts': '1508061253366-f7da158b6d46',
  'eggs': '1582722872445-44dc5f7e3c8f',
  'milk': '1550583724-b2692b85b150',
  'bread': '1509440159596-0249088772ff',
  'vegetables': '1542838132-92c53300491e',
  'ghee': '1601050690597-df0568f70950',
  // sports & fitness
  'dumbbell': '1517836357463-d25dfeac3438',
  'gym-weights': '1534438327276-14e5300c3a48',
  'yoga-mat': '1544367567-0f2fcb009e0b',
  'yoga-2': '1506126613408-eca07ce68773',
  'treadmill': '1571902943202-507ec2618e38',
  'basketball': '1546519638-68e109498ffc',
  'football': '1579952363873-27f3bade9f55',
  'cricket': '1531415074968-036ba1b575da',
  'cycling': '1534787238916-9ba6764efd4f',
  'running-shoes': '1476480862126-209bfaa8edc8',
  'skipping': '1599058917212-d750089bc07e',
  'sports-bottle': '1602143407151-7111542de6e8',
  // toys & kids
  'blocks': '1566576912321-d58ddd7a6088',
  'toy-car': '1596461404969-9ae70f2830c1',
  'doll': '1560167016-022b78a0258e',
  'puzzle': '1606167668584-78701c57f13d',
  'teddy': '1559454403-b8fb88521f11',
  'kids-bike': '1565193566173-7a0ee3dbe261',
  'skateboard': '1566576912321-d58ddd7a6088',
  // books & stationery
  'book-1': '1544947950-fa07a98d237f',
  'book-2': '1512820790803-83ca734da794',
  'book-3': '1543002588-bfa74002ed7e',
  'notebook': '1531346878377-a5be20888e57',
  'pen': '1585336261022-680e295ce3fe',
  'journal': '1544816155-12df9643f363',
  'art-set': '1513364776144-60967b0f800f',
  'desk-lamp': '1507473885765-e6ed057f782c',
  // hero banners (wide)
  'hero-1': '1441986300917-64674bd600d8',
  'hero-2': '1445205170230-053b83016050',
  'hero-3': '1483985988355-763728e1935b',
  'hero-4': '1556742049-0cfed4f6a45d',
  'hero-5': '1483985988355-763728e1935b',
  // categories
  'cat-electronics': '1498049794561-7780e7231661',
  'cat-fashion': '1445205170230-053b83016050',
  'cat-home': '1586023492125-27b2c045efd7',
  'cat-beauty': '1596462502278-27bfdc403348',
  'cat-fitness': '1517836357463-d25dfeac3438',
  'cat-books': '1524578271613-d550eacf6090',
  'cat-grocery': '1542838132-92c53300491e',
  'cat-toys': '1558060370-d644479cb6f7',
}

const jobs = []
for (const [key, id] of Object.entries(MANIFEST)) {
  let dir = OUT.products
  if (key.startsWith('hero-')) dir = OUT.hero
  if (key.startsWith('cat-')) dir = OUT.categories
  const file = join(dir, `${key}.jpg`)
  const url = `https://images.unsplash.com/photo-${id}?w=900&q=80&auto=format&fit=crop`
  jobs.push({ key, file, url })
}

const results = { ok: [], fail: [] }
const CONCURRENCY = 8
let idx = 0
async function worker() {
  while (idx < jobs.length) {
    const j = jobs[idx++]
    try {
      const res = await fetch(j.url, { signal: AbortSignal.timeout(20000) })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const buf = Buffer.from(await res.arrayBuffer())
      if (buf.length < 5000) throw new Error('too small')
      writeFileSync(j.file, buf)
      results.ok.push(j.key)
    } catch (e) {
      results.fail.push(`${j.key}: ${e.message}`)
    }
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker))
console.log(`OK ${results.ok.length} / FAIL ${results.fail.length}`)
results.fail.forEach((f) => console.log('FAIL', f))

