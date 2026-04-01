/**
 * Geographic slug detection for city/state names in URL paths.
 * Uses a curated list of ~1,000 top US cities + all 50 state abbreviations
 * to identify geographic components in flat-slug URLs.
 */

// All 50 US states + DC — lowercase abbreviations and full names as slugs
const STATE_SLUGS = new Set([
  "al", "ak", "az", "ar", "ca", "co", "ct", "de", "fl", "ga",
  "hi", "id", "il", "in", "ia", "ks", "ky", "la", "me", "md",
  "ma", "mi", "mn", "ms", "mo", "mt", "ne", "nv", "nh", "nj",
  "nm", "ny", "nc", "nd", "oh", "ok", "or", "pa", "ri", "sc",
  "sd", "tn", "tx", "ut", "vt", "va", "wa", "wv", "wi", "wy", "dc",
  "alabama", "alaska", "arizona", "arkansas", "california", "colorado",
  "connecticut", "delaware", "florida", "georgia", "hawaii", "idaho",
  "illinois", "indiana", "iowa", "kansas", "kentucky", "louisiana",
  "maine", "maryland", "massachusetts", "michigan", "minnesota",
  "mississippi", "missouri", "montana", "nebraska", "nevada",
  "new-hampshire", "new-jersey", "new-mexico", "new-york",
  "north-carolina", "north-dakota", "ohio", "oklahoma", "oregon",
  "pennsylvania", "rhode-island", "south-carolina", "south-dakota",
  "tennessee", "texas", "utah", "vermont", "virginia", "washington",
  "west-virginia", "wisconsin", "wyoming",
]);

// Top ~800 US cities (slug format). Covers the vast majority of
// service area pages for home services and legal verticals.
const CITY_SLUGS = new Set([
  // Top 100 by population
  "new-york", "los-angeles", "chicago", "houston", "phoenix",
  "philadelphia", "san-antonio", "san-diego", "dallas", "san-jose",
  "austin", "jacksonville", "fort-worth", "columbus", "charlotte",
  "indianapolis", "san-francisco", "seattle", "denver", "washington",
  "nashville", "oklahoma-city", "el-paso", "boston", "portland",
  "las-vegas", "memphis", "louisville", "baltimore", "milwaukee",
  "albuquerque", "tucson", "fresno", "mesa", "sacramento",
  "atlanta", "kansas-city", "colorado-springs", "omaha", "raleigh",
  "long-beach", "virginia-beach", "miami", "oakland", "minneapolis",
  "tulsa", "tampa", "arlington", "new-orleans", "bakersfield",
  "wichita", "cleveland", "aurora", "anaheim", "honolulu",
  "henderson", "stockton", "lexington", "riverside", "santa-ana",
  "orlando", "irvine", "cincinnati", "newark", "saint-paul",
  "pittsburgh", "greensboro", "st-louis", "lincoln", "plano",
  "anchorage", "durham", "jersey-city", "chandler", "chula-vista",
  "buffalo", "north-las-vegas", "gilbert", "madison", "reno",
  "toledo", "fort-wayne", "lubbock", "st-petersburg", "laredo",
  "irving", "chesapeake", "glendale", "winston-salem", "scottsdale",
  "garland", "boise", "norfolk", "spokane", "fremont",
  "richmond", "santa-clarita", "san-bernardino", "baton-rouge", "hialeah",
  // 100-300
  "tacoma", "modesto", "huntsville", "des-moines", "moreno-valley",
  "fontana", "fayetteville", "rochester", "salt-lake-city", "worcester",
  "port-st-lucie", "little-rock", "augusta", "oxnard", "birmingham",
  "montgomery", "grand-rapids", "huntington-beach", "tempe", "overland-park",
  "akron", "tallahassee", "cape-coral", "mobile", "knoxville",
  "shreveport", "providence", "chattanooga", "brownsville", "ontario",
  "newport-news", "fort-lauderdale", "sioux-falls", "peoria", "vancouver",
  "elk-grove", "salem", "springfield", "eugene", "mckinney",
  "pomona", "cary", "corona", "clarksville", "pasadena",
  "murfreesboro", "macon", "alexandria", "paterson", "lakewood",
  "columbia", "hayward", "killeen", "hollywood", "surprise",
  "naperville", "joliet", "sunnyvale", "torrance", "bridgeport",
  "savannah", "mesquite", "mcallen", "bellevue", "escondido",
  "west-valley-city", "joliet", "roseville", "thornton", "kent",
  "gainesville", "miramar", "beaumont", "coral-springs", "carrollton",
  "westminster", "midland", "murrieta", "sterling-heights", "dayton",
  "waco", "provo", "palmdale", "clearwater", "concord",
  "visalia", "abilene", "norman", "athens", "denton",
  "pearland", "round-rock", "richardson", "odessa", "arvada",
  "cambridge", "sugar-land", "allen", "lewisville", "tyler",
  "college-station", "green-bay", "west-jordan", "pueblo", "cedar-rapids",
  "new-braunfels", "north-charleston", "high-point", "broken-arrow", "league-city",
  "lakeland", "edinburg", "manchester", "longmont", "south-bend",
  "palm-bay", "pensacola", "columbia", "north-port", "bryan",
  // 300-500 (major metros and common service area cities)
  "boulder", "redmond", "plantation", "pompano-beach", "palm-coast",
  "boynton-beach", "davie", "sunrise", "deerfield-beach", "coconut-creek",
  "margate", "tamarac", "delray-beach", "boca-raton", "jupiter",
  "wellington", "royal-palm-beach", "west-palm-beach", "palm-beach-gardens",
  "stuart", "port-charlotte", "north-port", "sarasota", "bradenton",
  "naples", "fort-myers", "cape-coral", "bonita-springs",
  "ocala", "spring-hill", "wesley-chapel", "brandon", "riverview",
  "land-o-lakes", "new-port-richey", "palm-harbor", "dunedin",
  "largo", "seminole", "pinellas-park", "st-pete", "st-pete-beach",
  "daytona-beach", "deltona", "sanford", "kissimmee", "winter-park",
  "winter-garden", "apopka", "ocoee", "clermont", "leesburg",
  "melbourne", "titusville", "cocoa", "vero-beach",
  "tallahassee", "panama-city", "destin", "fort-walton-beach",
  // TX metros
  "katy", "spring", "the-woodlands", "conroe", "humble",
  "kingwood", "pearland", "league-city", "friendswood", "pasadena",
  "baytown", "galveston", "texas-city", "missouri-city",
  "cypress", "tomball", "magnolia", "richmond", "rosenberg",
  "sugar-land", "stafford", "bellaire", "west-university",
  "frisco", "prosper", "celina", "little-elm", "the-colony",
  "flower-mound", "highland-village", "corinth", "denton",
  "grapevine", "colleyville", "southlake", "keller", "north-richland-hills",
  "haltom-city", "bedford", "euless", "hurst",
  "mansfield", "cedar-hill", "duncanville", "desoto", "lancaster",
  "waxahachie", "midlothian", "red-oak", "ennis",
  // AZ metros
  "peoria", "surprise", "goodyear", "buckeye", "avondale",
  "litchfield-park", "sun-city", "sun-city-west",
  "cave-creek", "carefree", "fountain-hills", "paradise-valley",
  "queen-creek", "san-tan-valley", "maricopa", "casa-grande",
  "coolidge", "florence", "eloy",
  "flagstaff", "sedona", "prescott", "prescott-valley",
  "sierra-vista", "yuma", "lake-havasu-city", "bullhead-city",
  // CA metros
  "burbank", "glendale", "pasadena", "alhambra", "arcadia",
  "azusa", "covina", "west-covina", "diamond-bar", "walnut",
  "rowland-heights", "hacienda-heights", "la-puente",
  "whittier", "la-mirada", "norwalk", "cerritos", "lakewood",
  "downey", "bellflower", "paramount", "compton", "carson",
  "torrance", "redondo-beach", "hermosa-beach", "manhattan-beach",
  "el-segundo", "inglewood", "hawthorne", "gardena",
  "rancho-cucamonga", "upland", "claremont", "la-verne",
  "glendora", "san-dimas", "pomona", "chino", "chino-hills",
  "fontana", "rialto", "colton", "redlands", "yucaipa",
  "beaumont", "banning", "hemet", "temecula", "murrieta",
  "menifee", "lake-elsinore", "wildomar", "perris",
  "carlsbad", "oceanside", "vista", "san-marcos", "escondido",
  "poway", "el-cajon", "la-mesa", "santee", "alpine",
  "encinitas", "solana-beach", "del-mar",
]);

/**
 * Check if a slug segment is a known US city name.
 */
export function isCity(slug: string): boolean {
  return CITY_SLUGS.has(slug.toLowerCase());
}

/**
 * Check if a slug segment is a US state name or abbreviation.
 */
export function isState(slug: string): boolean {
  return STATE_SLUGS.has(slug.toLowerCase());
}

/**
 * Check if a slug segment looks geographic (city or state).
 */
export function isGeographic(slug: string): boolean {
  return isCity(slug) || isState(slug);
}

/**
 * Check if a slug contains a state abbreviation suffix.
 * Handles patterns like "phoenix-az", "miami-fl", "dallas-tx".
 */
export function hasStateSuffix(slug: string): boolean {
  const parts = slug.toLowerCase().split("-");
  const last = parts[parts.length - 1];
  return parts.length >= 2 && STATE_SLUGS.has(last) && last.length === 2;
}

/**
 * Extract the city portion from a slug with a state suffix.
 * "phoenix-az" → "phoenix", "fort-worth-tx" → "fort-worth"
 */
export function extractCityFromGeoSlug(slug: string): string | null {
  if (!hasStateSuffix(slug)) return null;
  const parts = slug.split("-");
  return parts.slice(0, -1).join("-");
}
