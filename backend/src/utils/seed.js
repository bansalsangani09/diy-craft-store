import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import Category from "../models/Category.js";
import Product from "../models/Product.js";
import Coupon from "../models/Coupon.js";
import Banner from "../models/Banner.js";
import Page from "../models/Page.js";
import Faq from "../models/Faq.js";
import { runMigrations } from "./migrate.js";

// All monetary values are stored in integer paise (1 INR = 100 paise)
const CATEGORIES_SEED = [
  {
    name: "Pottery DIY Kits",
    slug: "pottery",
    shortName: "Pottery",
    level: 1,
    tagline: "Air-dry stoneware & ceramic glazing",
    description:
      "Hand-build mugs, pinch bowls, and sculptural vessels at your kitchen table—no kiln required.",
    longDescription:
      "<p>Discover mindful hand-building with natural air-dry stoneware clay. Every box includes sculpting tools, sponge, mineral sealers, and a step-by-step video workshop.</p>",
    difficultyGuide: "Beginner: Pinch pots & coasters · Intermediate: Fluted mugs & sculptural vases",
    faqs: [
      { question: "Do I need a kiln or oven?", answer: "No. Our air-dry stoneware clay cures rock-solid at room temperature in 24–48 hours." },
      { question: "Are finished pieces water-resistant?", answer: "Yes, once coated with the included matte waterproof varnish." },
    ],
    startingPrice: 129900,
    displayOrder: 1,
    image: "/images/pottery-kit.jpg",
    bannerImage: "/images/pottery-kit.jpg",
    accent: "bg-clay-soft text-clay-dark",
    isActive: true,
  },
  {
    name: "Tufting Kits",
    slug: "tufting",
    shortName: "Tufting",
    level: 1,
    tagline: "Frames, wool yarns & punch-needle tools",
    description:
      "Punch and tuft tactile wall rugs, mirror frames, and plush coasters with curated wool palettes.",
    longDescription:
      "<p>Create textured wool textiles with our manual beginner-friendly tabletop punch-needle and oak tufting frames—no noisy machinery required.</p>",
    difficultyGuide: "Beginner: Coaster sets · Intermediate: Tabletop wall rugs & arched tapestries",
    faqs: [
      { question: "Is an electric tufting gun included?", answer: "No, our launch tufting kits use safe, quiet handheld punch-needle tools suited for home tables." },
    ],
    startingPrice: 189900,
    displayOrder: 2,
    image: "/images/tufting-kit.jpg",
    bannerImage: "/images/tufting-kit.jpg",
    accent: "bg-oat text-espresso",
    isActive: true,
  },
  {
    name: "Macramé Kits",
    slug: "macrame",
    shortName: "Macramé",
    level: 1,
    tagline: "Combed organic cotton cord & beechwood",
    description:
      "Knot architectural wall hangings and woven plant hangers with step-by-step knot diagrams.",
    longDescription:
      "<p>Unbleached single-twist and braided Indian cotton cords paired with smooth beechwood dowels and brass rings.</p>",
    difficultyGuide: "Beginner: Plant hangers · Intermediate: Woven wall tapestries",
    faqs: [
      { question: "Are the cords pre-cut?", answer: "Yes, cords are measured with clear step-by-step knot lengths." },
    ],
    startingPrice: 89900,
    displayOrder: 3,
    image: "/images/macrame-kit.jpg",
    bannerImage: "/images/macrame-kit.jpg",
    accent: "bg-sage-soft text-sage-dark",
    isActive: true,
  },
  {
    name: "Candle-Making Kits",
    slug: "candle-making",
    shortName: "Candle-Making",
    level: 1,
    tagline: "100% soy wax & botanical fragrances",
    description:
      "Pour small-batch apothecary candles scented with cedarwood, bergamot, fig, and wild lavender.",
    longDescription:
      "<p>Craft clean-burning soy and beeswax candles in amber apothecary glass with IFRA-certified botanical fragrance oils.</p>",
    difficultyGuide: "Beginner: Soy jar candles · Intermediate: Fluted beeswax tapers",
    faqs: [
      { question: "What kind of wax is used?", answer: "100% cosmetic-grade soy wax flakes with zero paraffin." },
    ],
    startingPrice: 99900,
    displayOrder: 4,
    image: "/images/candle-kit.svg",
    bannerImage: "/images/candle-kit.svg",
    accent: "bg-clay-soft text-clay-dark",
    isActive: true,
  },
  {
    name: "Paint-by-Numbers Kits",
    slug: "paint-by-numbers",
    shortName: "Paint-by-Numbers",
    level: 1,
    tagline: "Stretched linen canvases & matte acrylics",
    description:
      "Unwind with gallery-worthy botanical and architectural compositions on pre-stretched linen.",
    longDescription:
      "<p>Created by independent artists, each canvas arrives stretched on solid pine wood with pre-mixed opaque matte acrylics.</p>",
    difficultyGuide: "Beginner: Botanical blocks · Intermediate: Architectural courtyards",
    faqs: [
      { question: "Do I need to mix any paint colours?", answer: "No, all 18–26 pots are pre-mixed and numbered to match your canvas." },
    ],
    startingPrice: 84900,
    displayOrder: 5,
    image: "/images/paint-kit.jpg",
    bannerImage: "/images/paint-kit.jpg",
    accent: "bg-sage-soft text-sage-dark",
    isActive: true,
  },
];

const PRODUCTS_SEED = [
  {
    type: "kit",
    name: "Speckled Stoneware Mug & Coaster Kit",
    slug: "speckled-stoneware-mug-kit",
    sku: "POT-MUG-01",
    description:
      "Sculpt two dishwasher-safe mugs with raw speckled air-dry clay, matte sealers, and beechwood ribs.",
    longDescription:
      "Designed for slow Sunday mornings, this beginner-friendly pottery kit includes enough speckled air-dry stoneware clay for two generous coffee mugs and matching coasters.",
    category: "pottery",
    categoryLabel: "Pottery",
    tags: ["gift", "solo", "bestseller"],
    price: 149900,
    salePrice: 129900,
    gstRate: 12,
    hsnCode: "6914",
    images: ["/images/pottery-kit.jpg"],
    skillLevel: "beginner",
    estimatedDuration: "2.5 hrs",
    estimatedTimeMinutes: 150,
    participants: 1,
    messLevel: "medium",
    spaceNeeded: "Kitchen or dining table",
    kitContents: [
      "1.5 kg speckled air-dry stoneware clay",
      "5-piece beechwood & steel sculpting set",
      "Matte waterproof glaze & brush",
      "Printed lookbook + video workshop",
    ],
    whatsInside: [
      { name: "Speckled air-dry clay", quantity: "1.5 kg" },
      { name: "Sculpting tool kit", quantity: "5 pcs" },
      { name: "Matte waterproof sealer", quantity: "100 ml" },
      { name: "Video & printed guide", quantity: "1" },
    ],
    notIncluded: ["Small bowl of water", "Old newspaper or cloth"],
    variants: [
      { sku: "POT-MUG-01-STD", name: "Edition", value: "Solo (2 Mugs)", priceDelta: 0, stock: 24, isActive: true },
      { sku: "POT-MUG-01-DUO", name: "Edition", value: "Date Night (4 Mugs)", priceDelta: 80000, stock: 12, isActive: true },
    ],
    stock: 24,
    lowStockThreshold: 5,
    rating: 4.9,
    reviewCount: 318,
    badge: "Best Seller",
    isBestSeller: true,
    isNewArrival: false,
    isFeatured: true,
    status: "published",
    isActive: true,
  },
  {
    type: "kit",
    name: "Terracotta Arch Rug Tufting Kit",
    slug: "terracotta-arch-rug-tufting-kit",
    sku: "TUF-ARCH-01",
    description:
      "Complete tabletop tufting setup with solid oak frame, primary monk's cloth, and 6 wool yarn cones.",
    longDescription:
      "Bring tactile warmth to your entryway or studio wall. Our flagship manual punch-needle rug kit pairs a sturdy oak frame with 8-ply wool yarn.",
    category: "tufting",
    categoryLabel: "Tufting",
    tags: ["home-decor", "weekend"],
    price: 299900,
    salePrice: 259900,
    gstRate: 12,
    hsnCode: "5705",
    images: ["/images/tufting-kit.jpg"],
    skillLevel: "intermediate",
    estimatedDuration: "4–5 hrs",
    estimatedTimeMinutes: 270,
    participants: 1,
    messLevel: "low",
    spaceNeeded: "Desk or coffee table",
    kitContents: [
      "50×50 cm solid oak desktop frame",
      "Adjustable punch needle + monk's cloth",
      "6 wool yarn cones & felt backing",
      "Traceable arch pattern + video guide",
    ],
    whatsInside: [
      { name: "Solid oak tufting frame", quantity: "50×50 cm" },
      { name: "Wool yarn cones", quantity: "6 cones" },
      { name: "Punch needle & threader", quantity: "1 set" },
    ],
    notIncluded: ["Fabric scissors"],
    safetyNotes: "Recommended for ages 16+. Keep sharp needles away from children and pets.",
    stock: 11,
    lowStockThreshold: 5,
    rating: 4.9,
    reviewCount: 194,
    badge: "Best Seller",
    isBestSeller: true,
    isNewArrival: false,
    isFeatured: true,
    status: "published",
    isActive: true,
  },
  {
    type: "kit",
    name: "Amber Apothecary Soy Candle Duo Kit",
    slug: "amber-apothecary-soy-candle-kit",
    sku: "CND-AMB-01",
    description:
      "Hand-pour two 8 oz smoked-cedar and bergamot candles using natural soy wax and crackling wood wicks.",
    longDescription:
      "Transform your kitchen into an apothecary studio in under two hours with pre-measured cosmetic-grade soy wax flakes and phthalate-free botanical blends.",
    category: "candle-making",
    categoryLabel: "Candle-Making",
    tags: ["gift", "date-night", "bestseller"],
    price: 129900,
    salePrice: 109900,
    gstRate: 18,
    hsnCode: "3406",
    images: ["/images/candle-kit.svg"],
    skillLevel: "beginner",
    estimatedDuration: "90 mins",
    estimatedTimeMinutes: 90,
    participants: 2,
    messLevel: "low",
    spaceNeeded: "Kitchen stove or induction",
    kitContents: [
      "2 amber glass apothecary vessels",
      "500 g pure cosmetic-grade soy wax",
      "Cedarwood & bergamot botanical oil",
      "Stainless pouring pitcher & thermometer",
    ],
    whatsInside: [
      { name: "Amber glass jars", quantity: "2" },
      { name: "Cosmetic soy wax", quantity: "500 g" },
      { name: "Botanical fragrance oils", quantity: "30 ml" },
      { name: "Stainless pouring pitcher", quantity: "1" },
    ],
    notIncluded: ["Saucepan for double-boiler melting"],
    safetyNotes: "Adult supervision advised (18+). Hot melted wax can cause burns; never leave melting wax unattended.",
    variants: [
      { sku: "CND-AMB-01-CED", name: "Scent", value: "Smoked Cedar & Bergamot", priceDelta: 0, stock: 36, isActive: true },
      { sku: "CND-AMB-01-FIG", name: "Scent", value: "Wild Fig & Vetiver", priceDelta: 10000, stock: 18, isActive: true },
    ],
    stock: 36,
    lowStockThreshold: 5,
    rating: 4.9,
    reviewCount: 412,
    badge: "Best Seller",
    isBestSeller: true,
    isNewArrival: false,
    isFeatured: true,
    status: "published",
    isActive: true,
  },
  {
    type: "kit",
    name: "Woven Horizon Macramé Wall Hanging Kit",
    slug: "woven-horizon-macrame-wall-hanging-kit",
    sku: "MAC-HOR-01",
    description:
      "Create a textured 18-inch wall tapestry with 4 mm single-twist recycled cotton cord and a hand-sanded dowel.",
    longDescription:
      "Learn square knots, clove hitches, and sculptural fringe combing while creating a timeless neutral tapestry.",
    category: "macrame",
    categoryLabel: "Macramé",
    tags: ["home-decor", "solo"],
    price: 99900,
    salePrice: 89900,
    gstRate: 12,
    hsnCode: "5609",
    images: ["/images/macrame-kit.jpg"],
    skillLevel: "beginner",
    estimatedDuration: "2 hrs",
    estimatedTimeMinutes: 120,
    participants: 1,
    messLevel: "low",
    spaceNeeded: "Door hook or chair back",
    kitContents: [
      "90 m unbleached organic cotton cord",
      "45 cm European beechwood dowel",
      "Brass fringe comb & S-hooks",
      "Illustrated knot-by-knot manual",
    ],
    whatsInside: [
      { name: "Organic cotton cord", quantity: "90 m" },
      { name: "Beechwood dowel", quantity: "45 cm" },
      { name: "Brass fringe comb", quantity: "1" },
    ],
    notIncluded: ["Scissors"],
    stock: 29,
    lowStockThreshold: 5,
    rating: 4.8,
    reviewCount: 247,
    badge: "Best Seller",
    isBestSeller: true,
    isNewArrival: false,
    isFeatured: true,
    status: "published",
    isActive: true,
  },
  {
    type: "kit",
    name: "Mid-Century Botanical Paint-by-Numbers",
    slug: "mid-century-botanical-paint-by-numbers",
    sku: "PBN-BOT-01",
    description:
      "A soothing evening ritual featuring a pre-stretched 16×20 in linen canvas and 24 custom-mixed matte pigments.",
    longDescription:
      "Designed by independent illustrators, our Belgian linen paint-by-numbers kits replace glossy canvases with archival textured linen and ultra-opaque matte acrylics.",
    category: "paint-by-numbers",
    categoryLabel: "Paint-by-Numbers",
    tags: ["gift", "solo", "new"],
    price: 119900,
    salePrice: 99900,
    gstRate: 12,
    hsnCode: "9609",
    images: ["/images/paint-kit.jpg"],
    skillLevel: "beginner",
    estimatedDuration: "3–4 hrs",
    estimatedTimeMinutes: 210,
    participants: 1,
    messLevel: "low",
    spaceNeeded: "Desk or dining table",
    kitContents: [
      "16×20 in framed Belgian linen canvas",
      "24 numbered matte acrylic paint pots",
      "3 fine-detail birchwood brushes",
      "Brass hanging hardware",
    ],
    whatsInside: [
      { name: "Stretched Belgian linen canvas", quantity: "16×20 in" },
      { name: "Numbered matte acrylic pots", quantity: "24" },
      { name: "Birchwood detail brushes", quantity: "3" },
    ],
    notIncluded: ["Cup of rinse water"],
    variants: [
      { sku: "PBN-BOT-01-M", name: "Canvas Size", value: "12×16 in", priceDelta: 0, stock: 42, isActive: true },
      { sku: "PBN-BOT-01-L", name: "Canvas Size", value: "16×20 in", priceDelta: 30000, stock: 20, isActive: true },
    ],
    stock: 42,
    lowStockThreshold: 5,
    rating: 4.8,
    reviewCount: 285,
    badge: "New Arrival",
    isBestSeller: false,
    isNewArrival: true,
    isFeatured: true,
    status: "published",
    isActive: true,
  },
  {
    type: "kit",
    name: "Sculptural Pinch-Pot Vase & Catchall Kit",
    slug: "sculptural-pinch-pot-vase-kit",
    sku: "POT-VAS-02",
    description:
      "Craft an organic fluted bud vase and ring dish with warm terracotta clay and velvet-matte mineral finishes.",
    longDescription:
      "Explore mindful hand-building techniques to form a fluted dried-floral vase and matching bedside catchall dish.",
    category: "pottery",
    categoryLabel: "Pottery",
    tags: ["gift", "home-decor"],
    price: 159900,
    gstRate: 12,
    hsnCode: "6914",
    images: ["/images/pottery-kit.jpg"],
    skillLevel: "beginner",
    estimatedDuration: "3 hrs",
    estimatedTimeMinutes: 180,
    participants: 1,
    messLevel: "medium",
    spaceNeeded: "Tabletop",
    kitContents: [
      "2 kg warm terracotta air-dry clay",
      "Serrated rib, loop tool & sponge",
      "2 mineral paint shades + matte sealer",
      "Step-by-step video tutorial",
    ],
    whatsInside: [
      { name: "Terracotta air-dry clay", quantity: "2 kg" },
      { name: "Mineral paint shades", quantity: "2" },
    ],
    notIncluded: ["Water bowl"],
    stock: 18,
    lowStockThreshold: 5,
    rating: 4.9,
    reviewCount: 162,
    badge: "New Arrival",
    isBestSeller: false,
    isNewArrival: true,
    isFeatured: true,
    status: "published",
    isActive: true,
  },
  {
    type: "kit",
    name: "Sage & Oat Tufted Coaster Set (4-Pack)",
    slug: "sage-oat-tufted-coaster-set",
    sku: "TUF-CST-02",
    description:
      "An approachable weekend tufting project to punch, trim, and back four geometric wool tabletop coasters.",
    longDescription:
      "Ideal for first-time tufters, this compact desktop kit lets you experiment with loop and cut-pile textures.",
    category: "tufting",
    categoryLabel: "Tufting",
    tags: ["gift", "weekend"],
    price: 189900,
    gstRate: 12,
    hsnCode: "5705",
    images: ["/images/tufting-kit.jpg"],
    skillLevel: "beginner",
    estimatedDuration: "2.5 hrs",
    estimatedTimeMinutes: 150,
    participants: 1,
    messLevel: "low",
    spaceNeeded: "Tabletop",
    kitContents: [
      "Desktop punch-needle & tufting frame",
      "4 pre-drawn geometric templates",
      "Sage, oat & espresso wool bundles",
      "Precision duckbill trimming shears",
    ],
    whatsInside: [
      { name: "Desktop tufting frame", quantity: "1" },
      { name: "Wool yarn bundles", quantity: "4" },
    ],
    notIncluded: ["None"],
    safetyNotes: "Sharp shears and punch needle inside; recommended for ages 16+.",
    stock: 15,
    lowStockThreshold: 5,
    rating: 4.7,
    reviewCount: 109,
    badge: null,
    isBestSeller: false,
    isNewArrival: false,
    isFeatured: true,
    status: "published",
    isActive: true,
  },
  {
    type: "kit",
    name: "Wild Fig & Vetiver Beeswax Taper Kit",
    slug: "wild-fig-vetiver-beeswax-taper-kit",
    sku: "CND-TAP-02",
    description:
      "Hand-dip and mold six sculptural ribbed taper candles in unrefined beeswax infused with wild fig leaf.",
    longDescription:
      "Elevate your dining table with six clean-burning beeswax tapers using fluted silicone molds and square-braided cotton wicks.",
    category: "candle-making",
    categoryLabel: "Candle-Making",
    tags: ["gift", "dinner-party"],
    price: 114900,
    salePrice: 99900,
    gstRate: 18,
    hsnCode: "3406",
    images: ["/images/candle-kit.svg"],
    skillLevel: "intermediate",
    estimatedDuration: "2 hrs",
    estimatedTimeMinutes: 120,
    participants: 1,
    messLevel: "medium",
    spaceNeeded: "Kitchen stove",
    kitContents: [
      "600 g golden filtered beeswax pellets",
      "2 fluted silicone taper molds",
      "Braided square cotton wicks",
      "Wild fig & vetiver essence vial",
    ],
    whatsInside: [
      { name: "Filtered beeswax pellets", quantity: "600 g" },
      { name: "Fluted silicone molds", quantity: "2" },
    ],
    notIncluded: ["Double boiler pot"],
    safetyNotes: "18+ adult craft kit. Use heat-safe gloves when pouring hot beeswax.",
    stock: 21,
    lowStockThreshold: 5,
    rating: 4.8,
    reviewCount: 134,
    badge: "New Arrival",
    isBestSeller: false,
    isNewArrival: true,
    isFeatured: true,
    status: "published",
    isActive: true,
  },
  {
    type: "kit",
    name: "Knotted Brass & Cotton Plant Hanger Duo",
    slug: "knotted-brass-cotton-plant-hanger-duo",
    sku: "MAC-PLT-02",
    description:
      "Knot two suspended planter cradles with braided 5 mm organic cotton cord, solid brass rings, and oak beads.",
    longDescription:
      "A relaxing two-hour afternoon project that turns trailing pothos or ferns into floating living art.",
    category: "macrame",
    categoryLabel: "Macramé",
    tags: ["plants", "home-decor"],
    price: 89900,
    gstRate: 12,
    hsnCode: "5609",
    images: ["/images/macrame-kit.jpg"],
    skillLevel: "beginner",
    estimatedDuration: "90 mins",
    estimatedTimeMinutes: 90,
    participants: 1,
    messLevel: "low",
    spaceNeeded: "Any wall hook",
    kitContents: [
      "75 m braided 5 mm organic cotton cord",
      "2 solid brushed brass hanging rings",
      "12 turned oak accent beads",
      "Illustrated sizing & knot guide",
    ],
    whatsInside: [
      { name: "5 mm cotton cord", quantity: "75 m" },
      { name: "Brushed brass rings", quantity: "2" },
    ],
    notIncluded: ["Planter pots"],
    stock: 33,
    lowStockThreshold: 5,
    rating: 4.8,
    reviewCount: 176,
    badge: "New Arrival",
    isBestSeller: false,
    isNewArrival: true,
    isFeatured: false,
    status: "published",
    isActive: true,
  },
  {
    type: "kit",
    name: "Mediterranean Terracotta Courtyard Painting Kit",
    slug: "mediterranean-terracotta-courtyard-painting",
    sku: "PBN-CTY-02",
    description:
      "Unwind with warm sunlit arches, olive trees, and clay vessels on a gallery-wrapped linen canvas.",
    longDescription:
      "Created for calm evening painting sessions with 26 custom-blended earthy acrylic shades.",
    category: "paint-by-numbers",
    categoryLabel: "Paint-by-Numbers",
    tags: ["bestseller", "relaxation"],
    price: 124900,
    gstRate: 12,
    hsnCode: "9609",
    images: ["/images/paint-kit.jpg"],
    skillLevel: "intermediate",
    estimatedDuration: "4 hrs",
    estimatedTimeMinutes: 240,
    participants: 1,
    messLevel: "low",
    spaceNeeded: "Desk",
    kitContents: [
      "16×20 in stretched Belgian linen canvas",
      "26 matte archival acrylic pots",
      "4 detail & wash brushes",
      "Reference key + framing hardware",
    ],
    whatsInside: [
      { name: "Stretched linen canvas", quantity: "16×20 in" },
      { name: "Matte acrylic pots", quantity: "26" },
    ],
    notIncluded: ["Water cup"],
    stock: 27,
    lowStockThreshold: 5,
    rating: 4.9,
    reviewCount: 208,
    badge: "Best Seller",
    isBestSeller: true,
    isNewArrival: false,
    isFeatured: false,
    status: "published",
    isActive: true,
  },
  {
    type: "kit",
    name: "Minimalist Incense Holder & Match Striker Kit",
    slug: "minimalist-incense-holder-match-striker-kit",
    sku: "POT-INC-03",
    description:
      "Hand-build a sculptural ceramic incense vessel and textured stoneware match striker in one afternoon.",
    longDescription:
      "A thoughtful entry into hand-built ceramics featuring fine grogged clay, brass insert pins, and sandstone mineral glaze.",
    category: "pottery",
    categoryLabel: "Pottery",
    tags: ["gift", "mindfulness"],
    price: 129900,
    gstRate: 12,
    hsnCode: "6914",
    images: ["/images/pottery-kit.jpg"],
    skillLevel: "beginner",
    estimatedDuration: "2 hrs",
    estimatedTimeMinutes: 120,
    participants: 1,
    messLevel: "medium",
    spaceNeeded: "Tabletop",
    kitContents: [
      "1.2 kg natural stoneware air-dry clay",
      "Brass incense holder insert & striker pads",
      "Sandstone glaze & gloss sealer",
      "Sculpting tool + video workshop",
    ],
    whatsInside: [
      { name: "Natural stoneware clay", quantity: "1.2 kg" },
      { name: "Brass insert & striker pads", quantity: "1 set" },
    ],
    notIncluded: ["Water bowl"],
    stock: 19,
    lowStockThreshold: 5,
    rating: 4.7,
    reviewCount: 88,
    badge: null,
    isBestSeller: false,
    isNewArrival: false,
    isFeatured: false,
    status: "published",
    isActive: true,
  },
  {
    type: "kit",
    name: "Coastal Dunes Minimalist Paint-by-Numbers",
    slug: "coastal-dunes-minimalist-paint-by-numbers",
    sku: "PBN-CST-03",
    description:
      "Layered sand, sage grass, and muted horizon tones on pre-printed 12×16 in heavyweight cotton canvas.",
    longDescription:
      "An approachable 3-hour painting kit with large color blocks and serene coastal neutrals.",
    category: "paint-by-numbers",
    categoryLabel: "Paint-by-Numbers",
    tags: ["beginner", "calm"],
    price: 84900,
    gstRate: 12,
    hsnCode: "9609",
    images: ["/images/paint-kit.jpg"],
    skillLevel: "beginner",
    estimatedDuration: "2.5–3 hrs",
    estimatedTimeMinutes: 165,
    participants: 1,
    messLevel: "low",
    spaceNeeded: "Desk",
    kitContents: [
      "12×16 in pre-stretched cotton canvas",
      "18 custom matte acrylic paints",
      "3 ergonomic wooden brushes",
      "Wall mounting kit",
    ],
    whatsInside: [
      { name: "Pre-stretched cotton canvas", quantity: "12×16 in" },
      { name: "Matte acrylic pots", quantity: "18" },
    ],
    notIncluded: ["Water cup"],
    stock: 31,
    lowStockThreshold: 5,
    rating: 4.8,
    reviewCount: 151,
    badge: null,
    isBestSeller: false,
    isNewArrival: false,
    isFeatured: false,
    status: "published",
    isActive: true,
  },
];

const PAGES_SEED = [
  {
    type: "page",
    slug: "about",
    title: "About Craft & Create",
    body: "<h2>Our Studio Story</h2><p>Craft &amp; Create builds complete adult hobby boxes across five tactile disciplines: Paint-by-Numbers, Pottery, Tufting, Macramé, and Candle-Making. Every box pairs studio-grade materials with calm, chaptered video workshops so your first attempt feels intentional.</p>",
    status: "published",
  },
  {
    type: "page",
    slug: "shipping-policy",
    title: "Shipping Policy",
    body: "<h2>Pan-India Dispatch</h2><p>Orders are packed within 1–2 business days from our Gujarat studio. Standard shipping takes 4–7 business days across India and is free on orders above ₹1,499.</p>",
    status: "published",
  },
  {
    type: "page",
    slug: "returns-policy",
    title: "Return & Refund Policy",
    body: "<h2>Damaged, Missing or Wrong Items</h2><p>Because craft kits contain consumable clay, wax, and paints, opened kits cannot be returned for change-of-mind. If any component arrives damaged, missing, or incorrect, report it from your order page within 48 hours of delivery with photos for a prompt replacement or full refund.</p>",
    status: "published",
  },
  {
    type: "page",
    slug: "privacy-policy",
    title: "Privacy Policy",
    body: "<h2>Your Data</h2><p>We collect only the contact and shipping details needed to fulfil orders, prepare demo receipts, and send order notifications. Card and UPI credentials are processed directly by Razorpay and never stored on our servers.</p>",
    status: "published",
  },
  {
    type: "page",
    slug: "terms",
    title: "Terms & Conditions",
    body: "<h2>Terms of Sale</h2><p>All prices displayed on Craft &amp; Create are in Indian Rupees (INR) and inclusive of applicable GST unless noted otherwise. Candle-making and tufting kits are intended for adults (18+).</p>",
    status: "published",
  },
];

const FAQS_SEED = [
  { group: "kits", question: "Do I need to buy extra tools separately?", answer: "No. Every kit lists exact contents under 'What's inside' and common household items (like a water cup or scissors) under 'Not included'.", sortOrder: 1 },
  { group: "kits", question: "Are the kits suitable for complete beginners?", answer: "Yes! Filter by Beginner skill level and follow the QR video guide included inside every box.", sortOrder: 2 },
  { group: "shipping", question: "How long does delivery take?", answer: "Orders dispatch within 1–2 business days and arrive in 4–7 business days via Standard Shipping (2–3 days for Express).", sortOrder: 1 },
  { group: "payments", question: "Which payment methods are accepted?", answer: "We accept UPI, Credit/Debit Cards, Net Banking, and Wallets securely via Razorpay.", sortOrder: 1 },
  { group: "returns", question: "What if an item arrives damaged or missing?", answer: "Open your Order page within 48 hours of delivery, upload photos, and our team will issue a replacement or refund.", sortOrder: 1 },
];

export async function runSeed() {
  await connectDB();
  await runMigrations();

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
    const catId = categoryMap.get(prod.category);
    await Product.findOneAndUpdate(
      { slug: prod.slug },
      {
        ...prod,
        categoryRef: catId,
        categoryIds: catId ? [catId] : [],
        publishedAt: new Date(),
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  // Also seed a Journey Bundle linking Pottery + Candle kits
  const potteryProd = await Product.findOne({ slug: "speckled-stoneware-mug-kit" });
  const candleProd = await Product.findOne({ slug: "amber-apothecary-soy-candle-kit" });
  if (potteryProd && candleProd) {
    const catId = categoryMap.get("pottery");
    await Product.findOneAndUpdate(
      { slug: "date-night-pottery-candle-bundle" },
      {
        type: "bundle",
        name: "Date-Night Pottery & Soy Candle Bundle",
        slug: "date-night-pottery-candle-bundle",
        sku: "BND-DATE-01",
        description:
          "Pair our Speckled Stoneware Mug Kit and Amber Soy Candle Duo Kit for a screen-free evening for two.",
        longDescription:
          "Everything needed for a two-person weekend craft night: hand-build stoneware mugs and pour two botanical soy candles, saving ₹400 compared to buying separately.",
        category: "pottery",
        categoryRef: catId,
        categoryIds: [catId, categoryMap.get("candle-making")].filter(Boolean),
        categoryLabel: "Bundle",
        tags: ["bundle", "date-night", "gift"],
        price: 279800,
        salePrice: 239800,
        gstRate: 12,
        hsnCode: "9503",
        images: ["/images/hero-studio.jpg", "/images/pottery-kit.jpg"],
        skillLevel: "beginner",
        estimatedDuration: "3–4 hrs",
        estimatedTimeMinutes: 210,
        participants: 2,
        messLevel: "medium",
        spaceNeeded: "Dining table",
        kitContents: ["Speckled Stoneware Mug Kit", "Amber Apothecary Soy Candle Duo Kit"],
        whatsInside: [
          { name: "Speckled Stoneware Mug Kit", quantity: "1 full kit" },
          { name: "Amber Soy Candle Duo Kit", quantity: "1 full kit" },
        ],
        notIncluded: ["Water bowl", "Saucepan"],
        bundleItems: [
          { productId: potteryProd._id, quantity: 1 },
          { productId: candleProd._id, quantity: 1 },
        ],
        bundlePricing: { mode: "fixed", fixedPrice: 239800 },
        stock: Math.min(potteryProd.stock, candleProd.stock),
        lowStockThreshold: 5,
        rating: 4.9,
        reviewCount: 74,
        badge: "Bundle · Save ₹400",
        isFeatured: true,
        isBestSeller: false,
        isNewArrival: true,
        status: "published",
        publishedAt: new Date(),
        isActive: true,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  await Coupon.findOneAndUpdate(
    { code: "WELCOME10" },
    {
      code: "WELCOME10",
      name: "Welcome 10% First Order",
      description: "10% off up to ₹300 on your first order of ₹999 or more",
      discountType: "percentage",
      discountValue: 10,
      minOrderAmount: 99900,
      maxDiscountAmount: 30000,
      firstOrderOnly: true,
      appliesTo: "all",
      isActive: true,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  await Coupon.findOneAndUpdate(
    { code: "CRAFT15" },
    {
      code: "CRAFT15",
      name: "Studio Bundle 15% Off",
      description: "15% off studio orders above ₹1,499 (max ₹500)",
      discountType: "percentage",
      discountValue: 15,
      minOrderAmount: 149900,
      maxDiscountAmount: 50000,
      appliesTo: "all",
      isActive: true,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  await Banner.findOneAndUpdate(
    { title: "Studio Launch Hero" },
    {
      title: "Studio Launch Hero",
      imageDesktop: { url: "/images/hero-studio.jpg", alt: "Sunlit adult craft studio table" },
      imageMobile: { url: "/images/hero-studio.jpg", alt: "Sunlit adult craft studio table" },
      heading: "Make something tactile with your own two hands.",
      subheading:
        "Complete adult hobby boxes across Pottery, Tufting, Macramé, Candle-Making and Paint-by-Numbers.",
      ctaLabel: "Shop All Kits",
      ctaLink: "/shop",
      sortOrder: 1,
      isActive: true,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  for (const page of PAGES_SEED) {
    await Page.findOneAndUpdate({ slug: page.slug }, page, {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    });
  }

  if ((await Faq.countDocuments()) === 0) {
    await Faq.insertMany(FAQS_SEED);
  }

  console.log(
    `Seeded ${CATEGORIES_SEED.length} categories, ${PRODUCTS_SEED.length + 1} products/bundles (INR paise), 2 coupons, banners, pages & FAQs.`
  );
}

const isDirectRun =
  process.argv[1] && process.argv[1].toLowerCase().endsWith("seed.js");

if (isDirectRun) {
  runSeed()
    .then(async () => {
      await mongoose.disconnect();
    })
    .catch((err) => {
      console.error("Seed failed:", err);
      process.exit(1);
    });
}
