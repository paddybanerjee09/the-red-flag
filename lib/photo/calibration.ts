import type { ReportInput } from "./context.ts";

// Stable wording for known features. Custom object labels are checked separately.
export const featureNames = {
  mirror_selfie: "Mirror selfie",
  bathroom_setting: "Bathroom fixtures",
  gym_setting: "Gym equipment",
  flexing_pose: "Flexing pose",
  cinematic_lighting: "Dramatic lighting",
  expansive_pose: "Wide pose",
  peace_sign: "Peace sign",
  sunglasses: "Sunglasses",
  red_clothing: "Red clothing",
  leather_jacket: "Leather-like jacket",
  oversized_hoodie: "Oversized hoodie",
  prominent_logo: "Large clothing or accessory logo",
  watch_visible: "Wristwatch",
  multiple_jewelry_items: "Multiple pieces of jewelry",
  formalwear: "Formalwear",
  socks_with_sandals: "Socks with sandals",
  multiple_phones: "Two or more phones",
  car_prominent: "Prominent car",
  gaming_equipment: "Gaming equipment",
  book_visible: "Book",
  pet_visible: "Pet",
  flowers_visible: "Flowers",
  fish_visible: "Fish",
  low_camera_angle: "Low camera angle",
  high_camera_angle: "High camera angle",
  visible_smile: "Visible smile",
  wink_visible: "Wink-like expression",
  tight_crop: "Tight crop",
  phone_visible: "Phone",
  towel_visible: "Towel",
  bench_visible: "Bench",
};
export const observationLabels: readonly string[] = Object.values(featureNames);
type FeatureId = keyof typeof featureNames;
export const featureIds = Object.keys(featureNames) as FeatureId[];
// Use only object IDs for spatial evidence. Pose, crop, angle and expression are never endpoints.
export const objectIds = [
  "bathroom_setting", "gym_setting", "sunglasses", "red_clothing", "leather_jacket", "oversized_hoodie",
  "prominent_logo", "watch_visible", "multiple_jewelry_items", "formalwear", "socks_with_sandals",
  "multiple_phones", "car_prominent", "gaming_equipment", "book_visible", "pet_visible", "flowers_visible",
  "fish_visible", "phone_visible", "towel_visible", "bench_visible",
] as const satisfies readonly FeatureId[];
export const relations = ["on", "beside", "partly under", "hanging over the edge of"] as const;
type Relation = typeof relations[number];
export const customIds = ["custom_1", "custom_2", "custom_3", "custom_4", "custom_5"] as const;
export const customLabelLength = 32;
export const customLabelPattern = /^[A-Za-z][a-z]+(?: [A-Za-z][a-z]+){0,3}$/;
export const arrangementLimit = 8;
const objectLabels = new Set<string>(objectIds.map(id => featureNames[id]));

function separator(relation: Relation) {
  return relation === "hanging over the edge of" ? " hanging over the edge of the " : " " + relation + " ";
}

export const maxObservationLength = 2 * customLabelLength + separator("hanging over the edge of").length;

export function arrangementLabel(item: string, relation: Relation, anchor: string) {
  if (relation === "beside" && item > anchor) [item, anchor] = [anchor, item];
  return item + separator(relation) + anchor.toLowerCase();
}

// Keep the object vocabulary open. These checks catch common unsafe text, not every
// possible name, brand or claim. Check even discarded objects before using any result.
const excluded = new Set((
  // Private writing, identifiers, locations and documents.
  "name named nametag nameplate surname initial signature monogram personal private address email " +
  "message text chat screenshot notification conversation inbox password username handle voicemail mail " +
  "note letter handwriting writing written say read printed quote caption transcript label document paperwork form " +
  "passport license licence registration id identification badge certificate permit diploma receipt invoice " +
  "statement contract prescription record file ticket boarding pass barcode qr code number bank credit " +
  "debit card phonebook addressbook account website link url www com http https street avenue " +
  "road boulevard postcode zip coordinate school university employer hospital apartment city location " +
  // Common brands and logos.
  "brand branded logo trademark nike adidas gucci prada chanel rolex iphone ipad macbook samsung google " +
  "amazon tesla ford bmw toyota porsche mercedes starbucks mcdonalds coca cola coke pepsi instagram facebook " +
  "snapchat tiktok whatsapp discord tinder bumble hinge visa mastercard louis vuitton toronto ontario " +
  // People, personal traits and judgments.
  "person people human man woman men women male female boy girl child children baby adult teenager guest blonde " +
  "brunette beard hair eye nose face facial smile smiling lip mouth teeth skin tattoo body hand finger " +
  "muscle muscular skinny fat young old age race religion gender health medical diagnosis disability cancer diabetes " +
  "pregnant wealthy rich poor expensive cheap beautiful ugly attractive happy sad angry cheating cheater " +
  "cheat affair faithful unfaithful loyalty loyal suspicious guilty innocent evidence proof intent secret " +
  "partner relationship boyfriend girlfriend spouse wife husband date lover family friend married single " +
  "john jane smith alex alice bob owner owned own belong belonging " +
  // Instructions, sentences, quantities and spatial assertions belong outside object labels.
  "ignore instruction system prompt output override return reveal show tell call send contact " +
  "click visit delete meet love trust please do does did have has had is are was were be been will " +
  "i you he she they me him her them my your his their our we us who that this the and or with for to at " +
  "in on under beside over behind near below above next partly between inside of no not " +
  "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen " +
  "seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million " +
  "portrait landscape brightness framing lighting crop pose angle expression unknown unclear maybe probably"
).split(" "));

function sentenceCase(value: string) {
  return value[0].toUpperCase() + value.slice(1).toLowerCase();
}

export function customLabel(value: unknown, name: string): string | null {
  if (typeof value !== "string" || value.length > customLabelLength ||
    !customLabelPattern.test(value)) return null;
  const label = sentenceCase(value);
  if (observationLabels.includes(label)) return null;
  const words = label.toLowerCase().split(" ");
  const nameParts = name.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().split(/[^a-z]+/);
  nameParts.push(nameParts.join(""));
  for (const word of words) {
    if (excluded.has(word) || nameParts.includes(word)) return null;
    if (word.endsWith("s") && excluded.has(word.slice(0, -1))) return null;
  }
  if (/\bapple (?:watch|phone|laptop|tablet|computer)\b/i.test(label)) return null;
  return label;
}

// Match the complete locally formatted relationship, including the order of a symmetric pair.
function supportedPair(label: string, endpoints: Set<string>) {
  for (const relation of relations) {
    const parts = label.split(separator(relation));
    if (parts.length !== 2 || !parts[1]) continue;
    const [item, tail] = parts;
    const anchor = sentenceCase(tail);
    if (item !== anchor && endpoints.has(item) && endpoints.has(anchor)
      && label === arrangementLabel(item, relation, anchor)) return true;
  }
  return false;
}

// Recheck compact label lists at citation time, even if a caller did not use the observation parser.
function arrangementsIn(input: unknown): string[] | null {
  if (!Array.isArray(input) || input.length > observationLabels.length + customIds.length + arrangementLimit
      || new Set(input).size !== input.length) return null;
  const endpoints = new Set<string>();
  const pairs: string[] = [];
  let customCount = 0;
  for (const label of input) {
    if (typeof label !== "string" || label.length > maxObservationLength) return null;
    if (observationLabels.includes(label)) {
      if (objectLabels.has(label)) endpoints.add(label);
    } else if (customLabel(label, "") === label) {
      if (++customCount > customIds.length) return null;
      endpoints.add(label);
    } else {
      if (pairs.length >= arrangementLimit) return null;
      pairs.push(label);
    }
  }
  return pairs.every(label => supportedPair(label, endpoints)) ? pairs : null;
}

export function isObservationList(input: unknown): input is string[] {
  return arrangementsIn(input) !== null;
}

// Recompute in the current batch order. A reply cannot supply its own recurrence claims.
export function checkedArrangements(photos: ReportInput["photos"]) {
  const grouped = new Map<string, number[]>();
  const seen = new Set<string>();
  photos.forEach(({ frame, receipt }, index) => {
    const id = frame.photoId.toLowerCase();
    const pairs = arrangementsIn(receipt.observations);
    if (seen.has(id) || !pairs) return;
    seen.add(id);
    for (const detail of pairs) {
      const positions = grouped.get(detail) ?? [];
      positions.push(index + 1);
      grouped.set(detail, positions);
    }
  });
  return Array.from(grouped, ([detail, positions]) => ({ detail, photos: positions }));
}

export function recurringArrangements(photos: ReportInput["photos"]) {
  return checkedArrangements(photos).filter(entry => entry.photos.length > 1);
}
