export type Kind = "properties" | "posts" | "videos" | "media" | "settings";
export type Status = "draft" | "published" | "archived";
export interface Entry {
  id: string;
  slug: string;
  title: string;
  cover: string;
  status: Status;
  demo: boolean;
  updatedAt: string;
  publishedAt?: string;
  category?: string;
  excerpt?: string;
  body?: string;
  author?: string;
  relatedIds?: string[];
  nextUrl?: string;
  nextLabel?: string;
  seoTitle?: string;
  seoDescription?: string;
  socialImage?: string;
  location?: string;
  type?: string;
  bhk?: number;
  area?: number;
  basis?: string;
  price?: number;
  intent?: string;
  possession?: string;
  availability?: string;
  furnishing?: string;
  date?: string;
  checked?: string;
  gallery?: string[];
  questions?: string[];
  features?: string[];
  featured?: boolean;
  deposit?: number;
  maintenance?: number;
  sortOrder?: number;
  source?: string;
  rights?: string;
  caption?: string;
  duration?: number;
  floorplan?: string;
  projectRegistration?: string;
  frontage?: string;
  facing?: string;
  units?: string;
  brochure?: string;
  approved?: boolean;
  map?: string;
  captions?: string[];
  contact?: Partial<AgencySettings>;
}
export interface AgencySettings {
  phone: string;
  tel: string;
  email: string;
  additionalPhone: string;
  additionalTel: string;
  hours: string;
  waveAddress: string;
  adityaAddress: string;
  adityaMap: string;
  whatsapp: string;
  historyApproved: boolean;
  ownerApproved: boolean;
  proofApproved: boolean;
  proofText: string;
  reviewExcerptsApproved: boolean;
  startYear: number;
  owner: string;
  logo: string;
  featuredIds: string[];
}
export const areas = [
  "Wave City",
  "Aditya World City",
  "Indirapuram",
  "Greater Noida West",
  "NH-24, Ghaziabad",
];
export const types = [
  "Flat",
  "Builder floor",
  "Independent house",
  "Villa",
  "Residential plot",
  "Office",
  "Retail shop",
  "Warehouse",
];
export const agency = {
  name: "Choudhary & Jha Associates",
  category: "Real estate agency and property consultancy",
  credit: "JBD Technology",
  placeId: "ChIJCwTEnnPyDDkRQCPay-fGtoE",
  pin: "https://maps.app.goo.gl/8hi5aNdNA6tYStsQ7",
  coordinates: [28.6542517, 77.506146],
  plus: "MG34+PF Ghaziabad, Uttar Pradesh",
  directions:
    "https://www.google.com/maps/dir/?api=1&destination=Choudhary%20%26%20Jha%20Associates%2C%20Ghaziabad&destination_place_id=ChIJCwTEnnPyDDkRQCPay-fGtoE",
  title:
    "Property Dealers in Wave City, Ghaziabad | Choudhary & Jha Associates",
  description:
    "Explore flats, residential plots and commercial spaces in Ghaziabad. Compare shortlisted properties and request a site visit with Choudhary & Jha Associates.",
  hero: "/media/hero.webp",
  mobileHero: "/media/hero-mobile.webp",
  coverage:
    "Wave City, Aditya World City, the NH-24 corridor, Indirapuram, Noida, Greater Noida West, Greater Noida and selected Delhi NCR locations.",
  social: [] as string[],
  defaults: {
    phone: "+91 88518 88153",
    tel: "+918851888153",
    email: "jhaassociates1972@gmail.com",
    additionalPhone: "+91 99719 81422",
    additionalTel: "+919971981422",
    hours: "10 AM to 7 PM daily, India time. Holiday hours can vary.",
    waveAddress:
      "Office 13, 3rd Floor, Wave Galleria, Wave City Marg, Wave City, Ghaziabad, Uttar Pradesh 201015, India",
    adityaAddress:
      "405, 4th Floor, City Commercial, near City Apartment Gate No. 2, Aditya World City, Ghaziabad, Uttar Pradesh 201002, India",
    adityaMap: "",
    whatsapp: "",
    historyApproved: false,
    ownerApproved: false,
    proofApproved: false,
    proofText: "",
    reviewExcerptsApproved: false,
    startYear: 0,
    owner: "",
    logo: "/media/cj-dark.svg",
    featuredIds: ["CJ-01", "CJ-04", "CJ-05"],
  } satisfies AgencySettings,
};
export const reviews = [
  [
    "Ratan Jha",
    "Trust in a local agent",
    "a really trusted real estate agent in Ghaziabad",
    "x2xtFATkoRhqBTvv6",
  ],
  [
    "M Jha",
    "Comparing market options",
    "helped me make informed decisions",
    "6jDrCZQoHtbBssV87",
  ],
  [
    "M.Chandan Kumar",
    "Advisory service",
    "I highly recommend their services.",
    "SYLrbD29ChL8o5Ey8",
  ],
  [
    "Gobinda Jha",
    "Understanding a purchase",
    "They detailed the entire process",
    "YxHW5GKkdwRTnqiu7",
  ],
];
export const routes: Record<string, string> = {
  "": "Home",
  properties: "Properties",
  buy: "Buy a property",
  rent: "Rent a property",
  "sell-or-rent-out": "Sell or rent out",
  "new-launches": "New launches",
  "ready-to-move": "Ready to move",
  plots: "Residential plots",
  commercial: "Commercial property",
  industrial: "Industrial premises",
  localities: "Localities",
  "localities/wave-city": "Wave City",
  "localities/aditya-world-city": "Aditya World City",
  "localities/indirapuram": "Indirapuram",
  "localities/greater-noida-west": "Greater Noida West",
  about: "About the agency",
  team: "Meet the team",
  "how-we-work": "How we work",
  gallery: "Photo gallery",
  reviews: "Selected Google reviews",
  blog: "The property journal",
  videos: "Video journal",
  "buyers-guide": "Buyer’s guide",
  "sellers-guide": "Seller’s guide",
  "emi-calculator": "EMI calculator",
  "cost-planner": "Cost planner",
  "area-converter": "Area converter",
  compare: "Compare properties",
  saved: "Saved properties",
  faq: "Frequently asked questions",
  "book-a-visit": "Book a site visit",
  contact: "Contact our offices",
  privacy: "Privacy Policy",
  terms: "Terms",
  disclaimer: "Property Disclaimer",
};
export const groups: Record<string, string[]> = {
  Properties: [
    "properties",
    "buy",
    "rent",
    "plots",
    "commercial",
    "industrial",
    "new-launches",
    "ready-to-move",
  ],
  Localities: [
    "localities",
    ...Object.keys(routes).filter((r) => r.startsWith("localities/")),
  ],
  About: ["about", "team", "how-we-work", "gallery", "reviews"],
  Resources: [
    "blog",
    "videos",
    "buyers-guide",
    "sellers-guide",
    "emi-calculator",
    "cost-planner",
    "area-converter",
    "compare",
    "saved",
    "faq",
  ],
  Contact: ["contact", "book-a-visit", "sell-or-rent-out"],
};
export function slugify(t: string) {
  return t
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");
}
export const rupees = (n: number) =>
  "₹" + Math.round(n).toLocaleString("en-IN");
export function price(p: Entry) {
  let n = p.price ?? 0;
  return p.intent === "rent"
    ? rupees(n) + "/month"
    : n >= 1e7
      ? "₹" + (n / 1e7).toFixed(2).replace(/\.00$/, "") + " Cr"
      : n >= 1e5
        ? "₹" + (n / 1e5).toFixed(2).replace(/\.?0+$/, "") + " L"
        : rupees(n);
}
export const size = (p: Entry) =>
  (p.area ?? 0).toLocaleString("en-IN") + " " + p.basis;
export const available = (p: Entry) =>
  !["sold", "let"].includes(p.availability ?? "");
export function safeMedia(url: unknown) {
  if (typeof url !== "string") return "";
  if (/^\/(media|api\/media)\/[\w.-]+$/.test(url)) return url;
  try {
    const u = new URL(url);
    return u.protocol === "https:" &&
      u.pathname.includes("/storage/v1/object/public/cja-public/")
      ? url
      : "";
  } catch {
    return "";
  }
}
