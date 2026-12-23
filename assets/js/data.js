/* ==========================================================================
   NovaCart — static catalog data
   ========================================================================== */
window.CATALOG = [
  { sku: "NX-700",  name: "Nebula NX-700 Headphones", cat: "audio",     catLabel: "Audio",
    price: 249.00, was: 299.00, rating: 4.7, reviews: 318, stock: 24, flags: ["sale"],
    img: "assets/img/p-nx700.svg", color: "Midnight", sizes: ["Standard"],
    blurb: "Adaptive hybrid ANC, 42-hour battery, multipoint pairing to three devices.",
    specs: { Driver: "40 mm beryllium-coated", Battery: "42 h (ANC on)", Weight: "268 g",
             Codec: "LDAC, aptX Adaptive, AAC", Warranty: "2 years" } },

  { sku: "PM-220",  name: "Pulse Mini Bluetooth Speaker", cat: "audio", catLabel: "Audio",
    price: 89.00, was: null, rating: 4.4, reviews: 142, stock: 61, flags: ["new"],
    img: "assets/img/p-pm220.svg", color: "Sandstone", sizes: ["Standard"],
    blurb: "Pocket-size, IP67, pairs two units into a true stereo set.",
    specs: { Output: "2 × 8 W", Battery: "16 h", Weight: "410 g",
             Rating: "IP67", Warranty: "1 year" } },

  { sku: "SM-900",  name: "Studio Mic Pro Condenser", cat: "audio", catLabel: "Audio",
    price: 179.00, was: 219.00, rating: 4.8, reviews: 96, stock: 7, flags: ["sale", "hot"],
    img: "assets/img/p-sm900.svg", color: "Graphite", sizes: ["Standard"],
    blurb: "Large-diaphragm USB-C condenser with on-body gain and zero-latency monitoring.",
    specs: { Pattern: "Cardioid / Omni", Sample: "24-bit / 192 kHz", Weight: "720 g",
             Mount: "5/8\" thread", Warranty: "2 years" } },

  { sku: "OW-310",  name: "Orbit Smartwatch Series 3", cat: "wearables", catLabel: "Wearables",
    price: 329.00, was: null, rating: 4.5, reviews: 511, stock: 18, flags: ["hot"],
    img: "assets/img/p-ow310.svg", color: "Titanium", sizes: ["41 mm", "45 mm"],
    blurb: "Sapphire crystal, dual-band GNSS, 11-day typical battery.",
    specs: { Display: "1.4\" AMOLED", Battery: "11 days", Water: "10 ATM",
             Sensors: "HR, SpO₂, ECG, skin temp", Warranty: "2 years" } },

  { sku: "TB-120",  name: "Trace Fitness Band", cat: "wearables", catLabel: "Wearables",
    price: 69.00, was: 89.00, rating: 4.1, reviews: 804, stock: 103, flags: ["sale"],
    img: "assets/img/p-tb120.svg", color: "Coral", sizes: ["S/M", "L/XL"],
    blurb: "Lightweight tracker with sleep staging and 18 workout profiles.",
    specs: { Display: "0.96\" OLED", Battery: "14 days", Water: "5 ATM",
             Weight: "22 g", Warranty: "1 year" } },

  { sku: "HR-050",  name: "Halo Smart Ring", cat: "wearables", catLabel: "Wearables",
    price: 299.00, was: null, rating: 4.2, reviews: 63, stock: 0, flags: ["new"],
    img: "assets/img/p-hr050.svg", color: "Brushed Silver", sizes: ["7", "8", "9", "10", "11"],
    blurb: "Titanium shell, continuous recovery scoring, no subscription required.",
    specs: { Material: "Grade-5 titanium", Battery: "7 days", Water: "10 ATM",
             Weight: "4 g", Warranty: "1 year" } },

  { sku: "KS-87",   name: "Keystone 87 Mechanical Keyboard", cat: "desk", catLabel: "Desk",
    price: 159.00, was: null, rating: 4.9, reviews: 227, stock: 35, flags: ["hot"],
    img: "assets/img/p-ks87.svg", color: "Fog White", sizes: ["TKL", "Full size"],
    blurb: "Gasket-mounted, hot-swap sockets, triple-layer dampening, QMK compatible.",
    specs: { Layout: "87-key TKL", Switch: "Linear 45 g", Connection: "USB-C / 2.4 GHz / BT",
             Battery: "4000 mAh", Warranty: "2 years" } },

  { sku: "LD-400",  name: "Lumen Desk Lamp", cat: "desk", catLabel: "Desk",
    price: 119.00, was: 139.00, rating: 4.3, reviews: 188, stock: 42, flags: ["sale"],
    img: "assets/img/p-ld400.svg", color: "Matte Black", sizes: ["Standard"],
    blurb: "Asymmetric optic, CRI 95, stepless 2700–6500 K tuning.",
    specs: { Output: "1200 lm", CRI: "95+", Temp: "2700–6500 K",
             Power: "18 W", Warranty: "3 years" } },

  { sku: "RS-200",  name: "Riser Aluminium Laptop Stand", cat: "desk", catLabel: "Desk",
    price: 59.00, was: null, rating: 4.6, reviews: 341, stock: 77, flags: [],
    img: "assets/img/p-rs200.svg", color: "Silver", sizes: ["Standard"],
    blurb: "Single-piece 6063 aluminium, holds up to 17\" and 8 kg.",
    specs: { Material: "6063 aluminium", Fits: "Up to 17\"", Load: "8 kg",
             Weight: "1.1 kg", Warranty: "2 years" } },

  { sku: "VC-100",  name: "Volt 100 W GaN Charger", cat: "power", catLabel: "Power",
    price: 79.00, was: 95.00, rating: 4.7, reviews: 452, stock: 58, flags: ["sale"],
    img: "assets/img/p-vc100.svg", color: "White", sizes: ["EU", "UK", "US"],
    blurb: "Four ports, 100 W total, intelligent per-port negotiation.",
    specs: { Output: "100 W total", Ports: "3 × USB-C, 1 × USB-A",
             Tech: "GaN III", Size: "68 × 68 × 31 mm", Warranty: "2 years" } },

  { sku: "CB-20K",  name: "Cell 20K Power Bank", cat: "power", catLabel: "Power",
    price: 64.00, was: null, rating: 4.4, reviews: 276, stock: 12, flags: [],
    img: "assets/img/p-cb20k.svg", color: "Slate", sizes: ["Standard"],
    blurb: "20 000 mAh, 65 W bidirectional, cabin-baggage compliant.",
    specs: { Capacity: "20 000 mAh", Output: "65 W PD", Recharge: "1.8 h",
             Weight: "395 g", Warranty: "18 months" } },

  { sku: "LC-KIT",  name: "Loop Braided Cable Kit", cat: "power", catLabel: "Power",
    price: 34.00, was: 44.00, rating: 4.0, reviews: 129, stock: 210, flags: ["sale", "new"],
    img: "assets/img/p-lckit.svg", color: "Charcoal", sizes: ["0.5 m", "1 m", "2 m"],
    blurb: "Three braided USB-C cables, 240 W rated, with magnetic ties.",
    specs: { Rating: "240 W / 40 Gbps", Lengths: "0.5 / 1 / 2 m",
             Jacket: "Braided nylon", Bend: "25 000 cycles", Warranty: "1 year" } }
];

window.CATEGORIES = [
  { key: "audio",     label: "Audio" },
  { key: "wearables", label: "Wearables" },
  { key: "desk",      label: "Desk" },
  { key: "power",     label: "Power" }
];

window.COUNTRIES = [
  "Australia", "Austria", "Belgium", "Brazil", "Bulgaria", "Canada", "Chile", "Croatia",
  "Czechia", "Denmark", "Estonia", "Finland", "France", "Germany", "Greece", "Hungary",
  "Iceland", "India", "Indonesia", "Ireland", "Israel", "Italy", "Japan", "Latvia",
  "Lithuania", "Luxembourg", "Malaysia", "Mexico", "Netherlands", "New Zealand", "Norway",
  "Philippines", "Poland", "Portugal", "Romania", "Singapore", "Slovakia", "Slovenia",
  "South Africa", "South Korea", "Spain", "Sweden", "Switzerland", "Thailand",
  "United Arab Emirates", "United Kingdom", "United States", "Vietnam"
];

window.CITIES = [
  "Amsterdam", "Austin", "Bangalore", "Barcelona", "Berlin", "Boston", "Brisbane", "Bristol",
  "Chicago", "Copenhagen", "Dallas", "Denver", "Dublin", "Dubai", "Edinburgh", "Frankfurt",
  "Helsinki", "Hyderabad", "Lisbon", "London", "Madrid", "Manchester", "Melbourne", "Miami",
  "Milan", "Montreal", "Mumbai", "Munich", "New York", "Oslo", "Paris", "Perth", "Portland",
  "Prague", "Pune", "Rotterdam", "San Diego", "San Francisco", "Seattle", "Seoul",
  "Singapore", "Stockholm", "Sydney", "Tokyo", "Toronto", "Vancouver", "Vienna", "Warsaw",
  "Wellington", "Zurich"
];

window.REVIEWS = [
  { sku: "NX-700", author: "Priya N.",  stars: 5, date: "2026-11-02", title: "Best ANC I have used",
    body: "Flight from Mumbai to London and the engine noise basically vanished. Pairing to laptop and phone at once works without fuss." },
  { sku: "NX-700", author: "Tom H.",    stars: 4, date: "2026-10-18", title: "Great, slightly heavy",
    body: "Sound is excellent and the app is simple. After about four hours the clamp gets noticeable for me." },
  { sku: "NX-700", author: "Mira K.",   stars: 5, date: "2026-09-27", title: "Battery claim holds up",
    body: "I charge it roughly once a fortnight with daily commuting use. Fast charge is genuinely fast." }
];
