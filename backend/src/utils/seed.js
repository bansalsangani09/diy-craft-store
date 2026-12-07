import "dotenv/config";
import connectDB from "../config/db.js";
import Category from "../models/Category.js";
import Product from "../models/Product.js";
import Coupon from "../models/Coupon.js";
import mongoose from "mongoose";

const CATEGORIES_SEED = [
  {
    name: "Pottery DIY Kits",
    slug: "pottery",
    shortName: "Pottery",
    tagline: "Air-dry stoneware & ceramic glazing",
    description:
      "Hand-build mugs, pinch bowls, and sculptural vessels at your kitchen table—no kiln required.",
    startingPrice: 54,
    displayOrder: 1,
    image: "/images/pottery-kit.jpg",
    accent: "bg-clay-soft text-clay-dark",
  },
  {
    name: "Tufting Kits",
    slug: "tufting",
    shortName: "Tufting",
    tagline: "Frames, wool yarns & tufting tools",
    description:
      "Punch and tuft tactile wall rugs, mirror frames, and plush coasters with curated wool palettes.",
    startingPrice: 118,
    displayOrder: 2,
    image: "/images/tufting-kit.jpg",
    accent: "bg-oat text-espresso",
  },
  {
    name: "Macramé Kits",
    slug: "macrame",
    shortName: "Macramé",
    tagline: "Combed organic cotton cord & beechwood",
    description:
      "Knot architectural wall hangings and woven plant hangers with step-by-step knot diagrams.",
    startingPrice: 42,
    displayOrder: 3,
    image: "/images/macrame-kit.jpg",
    accent: "bg-sage-soft text-sage-dark",
  },
  {
    name: "Candle-Making Kits",
    slug: "candle-making",
    shortName: "Candle-Making",
    tagline: "100% soy wax & botanical fragrances",
    description:
      "Pour small-batch apothecary candles scented with cedarwood, bergamot, fig, and wild lavender.",
    startingPrice: 48,
    displayOrder: 4,
    image: "/images/candle-kit.svg",
    accent: "bg-clay-soft text-clay-dark",
  },
  {
    name: "Paint-by-Numbers Kits",
    slug: "paint-by-numbers",
    shortName: "Paint-by-Numbers",
    tagline: "Stretched linen canvases & matte acrylics",
    description:
      "Unwind with gallery-worthy botanical and architectural compositions on pre-stretched linen.",
    startingPrice: 38,
    displayOrder: 5,
    image: "/images/paint-kit.jpg",
    accent: "bg-sage-soft text-sage-dark",
  },
];

const PRODUCTS_SEED = [
  {
    name: "Speckled Stoneware Mug & Coaster Kit",
    slug: "speckled-stoneware-mug-kit",
    description:
      "Sculpt two dishwasher-safe mugs with raw speckled air-dry clay, matte sealers, and beechwood ribs.",
    longDescription:
      "Designed for slow Sunday mornings, this beginner-friendly pottery kit includes enough speckled air-dry stoneware clay for two generous coffee mugs and matching coasters.",
    category: "pottery",
    categoryLabel: "Pottery",
    price: 58,
    images: ["/images/pottery-kit.jpg"],
    skillLevel: "beginner",
    estimatedDuration: "2.5 hrs",
    kitContents: [
      "1.5 kg speckled air-dry stoneware clay",
      "5-piece beechwood & steel sculpting set",
      "Matte waterproof glaze & brush",
      "Printed lookbook + video workshop",
    ],
    stock: 24,
    rating: 4.9,
    reviewCount: 318,
    badge: "Best Seller",
    isBestSeller: true,
    isNewArrival: false,
    isFeatured: true,
  },
  {
    name: "Terracotta Arch Rug Tufting Kit",
    slug: "terracotta-arch-rug-tufting-kit",
    description:
      "Complete tabletop tufting setup with solid oak frame, primary monk's cloth, and 6 wool yarn cones.",
    longDescription:
      "Bring tactile warmth to your entryway or studio wall. Our flagship rug tufting kit pairs a sturdy, clamp-ready solid oak frame with 8-ply New Zealand wool yarn.",
    category: "tufting",
    categoryLabel: "Tufting",
    price: 168,
    images: ["/images/tufting-kit.jpg"],
    skillLevel: "intermediate",
    estimatedDuration: "4–5 hrs",
    kitContents: [
      "50×50 cm solid oak desktop frame",
      "8-ply New Zealand wool yarn cones",
      "Latex backing adhesive & felt sheet",
      "Traceable arch pattern + video guide",
    ],
    stock: 11,
    rating: 4.9,
    reviewCount: 194,
    badge: "Best Seller",
    isBestSeller: true,
    isNewArrival: false,
    isFeatured: true,
  },
  {
    name: "Amber Apothecary Soy Candle Duo Kit",
    slug: "amber-apothecary-soy-candle-kit",
    description:
      "Hand-pour two 8 oz smoked-cedar and bergamot candles using natural soy wax and crackling wood wicks.",
    longDescription:
      "Transform your kitchen into an apothecary studio in under two hours with pre-measured cosmetic-grade soy wax flakes and phthalate-free botanical blends.",
    category: "candle-making",
    categoryLabel: "Candle-Making",
    price: 54,
    images: ["/images/candle-kit.svg"],
    skillLevel: "beginner",
    estimatedDuration: "90 mins",
    kitContents: [
      "2 amber glass apothecary vessels",
      "500 g pure cosmetic-grade soy wax",
      "Cedarwood & bergamot botanical oil",
      "Stainless pouring pitcher & thermometer",
    ],
    stock: 36,
    rating: 4.9,
    reviewCount: 412,
    badge: "Best Seller",
    isBestSeller: true,
    isNewArrival: false,
    isFeatured: true,
  },
  {
    name: "Woven Horizon Macramé Wall Hanging Kit",
    slug: "woven-horizon-macrame-wall-hanging-kit",
    description:
      "Create a textured 18-inch wall tapestry with 4 mm single-twist recycled cotton cord and a hand-sanded dowel.",
    longDescription:
      "Learn square knots, clove hitches, and sculptural fringe combing while creating a timeless neutral tapestry.",
    category: "macrame",
    categoryLabel: "Macramé",
    price: 46,
    images: ["/images/macrame-kit.jpg"],
    skillLevel: "beginner",
    estimatedDuration: "2 hrs",
    kitContents: [
      "90 m unbleached organic cotton cord",
      "45 cm European beechwood dowel",
      "Brass fringe comb & S-hooks",
      "Illustrated knot-by-knot manual",
    ],
    stock: 29,
    rating: 4.8,
    reviewCount: 247,
    badge: "Best Seller",
    isBestSeller: true,
    isNewArrival: false,
    isFeatured: true,
  },
  {
    name: "Mid-Century Botanical Paint-by-Numbers",
    slug: "mid-century-botanical-paint-by-numbers",
    description:
      "A soothing evening ritual featuring a pre-stretched 16×20 in linen canvas and 24 custom-mixed matte pigments.",
    longDescription:
      "Designed by independent illustrators, our Belgian linen paint-by-numbers kits replace glossy canvases with archival textured linen and ultra-opaque matte acrylics.",
    category: "paint-by-numbers",
    categoryLabel: "Paint-by-Numbers",
    price: 42,
    images: ["/images/paint-kit.jpg"],
    skillLevel: "beginner",
    estimatedDuration: "3–4 hrs",
    kitContents: [
      "16×20 in framed Belgian linen canvas",
      "24 numbered matte acrylic paint pots",
      "3 fine-detail birchwood brushes",
      "Brass hanging hardware",
    ],
    stock: 42,
    rating: 4.8,
    reviewCount: 285,
    badge: "New Arrival",
    isBestSeller: false,
    isNewArrival: true,
    isFeatured: true,
  },
  {
    name: "Sculptural Pinch-Pot Vase & Catchall Kit",
    slug: "sculptural-pinch-pot-vase-kit",
    description:
      "Craft an organic fluted bud vase and ring dish with warm terracotta clay and velvet-matte mineral finishes.",
    longDescription:
      "Explore mindful hand-building techniques to form a fluted dried-floral vase and matching bedside catchall dish.",
    category: "pottery",
    categoryLabel: "Pottery",
    price: 64,
    images: ["/images/pottery-kit.jpg"],
    skillLevel: "beginner",
    estimatedDuration: "3 hrs",
    kitContents: [
      "2 kg warm terracotta air-dry clay",
      "Serrated rib, loop tool & sponge",
      "2 mineral paint shades + matte sealer",
      "Step-by-step video tutorial",
    ],
    stock: 18,
    rating: 4.9,
    reviewCount: 162,
    badge: "New Arrival",
    isBestSeller: false,
    isNewArrival: true,
    isFeatured: true,
  },
  {
    name: "Sage & Oat Tufted Coaster Set (4-Pack)",
    slug: "sage-oat-tufted-coaster-set",
    description:
      "An approachable weekend tufting project to punch, trim, and back four geometric wool tabletop coasters.",
    longDescription:
      "Ideal for first-time tufters, this compact desktop kit lets you experiment with loop and cut-pile textures.",
    category: "tufting",
    categoryLabel: "Tufting",
    price: 118,
    images: ["/images/tufting-kit.jpg"],
    skillLevel: "beginner",
    estimatedDuration: "2.5 hrs",
    kitContents: [
      "Desktop punch-needle & tufting frame",
      "4 pre-drawn geometric templates",
      "Sage, oat & espresso wool bundles",
      "Precision duckbill trimming shears",
    ],
    stock: 15,
    rating: 4.7,
    reviewCount: 109,
    badge: null,
    isBestSeller: false,
    isNewArrival: false,
    isFeatured: true,
  },
  {
    name: "Wild Fig & Vetiver Beeswax Taper Kit",
    slug: "wild-fig-vetiver-beeswax-taper-kit",
    description:
      "Hand-dip and mold six sculptural ribbed taper candles in unrefined beeswax infused with wild fig leaf.",
    longDescription:
      "Elevate your dining table with six clean-burning beeswax tapers using fluted silicone molds and square-braided cotton wicks.",
    category: "candle-making",
    categoryLabel: "Candle-Making",
    price: 48,
    images: ["/images/candle-kit.svg"],
    skillLevel: "intermediate",
    estimatedDuration: "2 hrs",
    kitContents: [
      "600 g golden filtered beeswax pellets",
      "2 fluted silicone taper molds",
      "Braided square cotton wicks",
      "Wild fig & vetiver essence vial",
    ],
    stock: 21,
    rating: 4.8,
    reviewCount: 134,
    badge: "New Arrival",
    isBestSeller: false,
    isNewArrival: true,
    isFeatured: true,
  },
  {
    name: "Knotted Brass & Cotton Plant Hanger Duo",
    slug: "knotted-brass-cotton-plant-hanger-duo",
    description:
      "Knot two suspended planter cradles with braided 5 mm organic cotton cord, solid brass rings, and oak beads.",
    longDescription:
      "A relaxing two-hour afternoon project that turns trailing pothos or ferns into floating living art.",
    category: "macrame",
    categoryLabel: "Macramé",
    price: 42,
    images: ["/images/macrame-kit.jpg"],
    skillLevel: "beginner",
    estimatedDuration: "90 mins",
    kitContents: [
      "75 m braided 5 mm organic cotton cord",
      "2 solid brushed brass hanging rings",
      "12 turned oak accent beads",
      "Illustrated sizing & knot guide",
    ],
    stock: 33,
    rating: 4.8,
    reviewCount: 176,
    badge: "New Arrival",
    isBestSeller: false,
    isNewArrival: true,
    isFeatured: false,
  },
  {
    name: "Mediterranean Terracotta Courtyard Painting Kit",
    slug: "mediterranean-terracotta-courtyard-painting",
    description:
      "Unwind with warm sunlit arches, olive trees, and clay vessels on a gallery-wrapped linen canvas.",
    longDescription:
      "Created for calm evening painting sessions with 26 custom-blended earthy acrylic shades.",
    category: "paint-by-numbers",
    categoryLabel: "Paint-by-Numbers",
    price: 44,
    images: ["/images/paint-kit.jpg"],
    skillLevel: "intermediate",
    estimatedDuration: "4 hrs",
    kitContents: [
      "16×20 in stretched Belgian linen canvas",
      "26 matte archival acrylic pots",
      "4 detail & wash brushes",
      "Reference key + framing hardware",
    ],
    stock: 27,
    rating: 4.9,
    reviewCount: 208,
    badge: "Best Seller",
    isBestSeller: true,
    isNewArrival: false,
    isFeatured: false,
  },
  {
    name: "Minimalist Incense Holder & Match Striker Kit",
    slug: "minimalist-incense-holder-match-striker-kit",
    description:
      "Hand-build a sculptural ceramic incense vessel and textured stoneware match striker in one afternoon.",
    longDescription:
      "A thoughtful entry into hand-built ceramics featuring fine grogged clay, brass insert pins, and sandstone mineral glaze.",
    category: "pottery",
    categoryLabel: "Pottery",
    price: 54,
    images: ["/images/pottery-kit.jpg"],
    skillLevel: "beginner",
    estimatedDuration: "2 hrs",
    kitContents: [
      "1.2 kg natural stoneware air-dry clay",
      "Brass incense holder insert & striker pads",
      "Sandstone glaze & gloss sealer",
      "Sculpting tool + video workshop",
    ],
    stock: 19,
    rating: 4.7,
    reviewCount: 88,
    badge: null,
    isBestSeller: false,
    isNewArrival: false,
    isFeatured: false,
  },
  {
    name: "Coastal Dunes Minimalist Paint-by-Numbers",
    slug: "coastal-dunes-minimalist-paint-by-numbers",
    description:
      "Layered sand, sage grass, and muted horizon tones on pre-printed 12×16 in heavyweight cotton canvas.",
    longDescription:
      "An approachable 3-hour painting kit with large color blocks and serene coastal neutrals.",
    category: "paint-by-numbers",
    categoryLabel: "Paint-by-Numbers",
    price: 38,
    images: ["/images/paint-kit.jpg"],
    skillLevel: "beginner",
    estimatedDuration: "2.5–3 hrs",
    kitContents: [
      "12×16 in pre-stretched cotton canvas",
      "18 custom matte acrylic paints",
      "3 ergonomic wooden brushes",
      "Wall mounting kit",
    ],
    stock: 31,
    rating: 4.8,
    reviewCount: 151,
    badge: null,
    isBestSeller: false,
    isNewArrival: false,
    isFeatured: false,
  },
];

async function runSeed() {
  await connectDB();

  const categoryMap = new Map();
  for (const cat of CATEGORIES_SEED) {
    const doc = await Category.findOneAndUpdate({ slug: cat.slug }, cat, {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    });
    categoryMap.set(cat.slug, doc._id);
  }

  for (const prod of PRODUCTS_SEED) {
    await Product.findOneAndUpdate(
      { slug: prod.slug },
      { ...prod, categoryRef: categoryMap.get(prod.category) },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  await Coupon.findOneAndUpdate(
    { code: "CRAFT15" },
    {
      code: "CRAFT15",
      description: "15% off studio bundle orders over $75",
      discountType: "percentage",
      discountValue: 15,
      minOrderAmount: 75,
      maxDiscountAmount: 45,
      isActive: true,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  console.log(
    `Seeded ${CATEGORIES_SEED.length} categories, ${PRODUCTS_SEED.length} products, and sample coupon.`
  );
  await mongoose.disconnect();
}

runSeed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
