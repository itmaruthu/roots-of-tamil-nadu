// Place types: label, sprite icon, colour token, filter group and schema.org type.
// Pure data, shared by the browser and the Node build script.

export const TYPES = {
  temple:   { label: 'Temple',          group: 'temple',   schema: 'HinduTemple' },
  heritage: { label: 'Heritage',        group: 'heritage', schema: 'TouristAttraction' },
  market:   { label: 'Flower market',   group: 'market',   schema: 'TouristAttraction' },
  grocery:  { label: 'Groceries & spices', group: 'market', schema: 'TouristAttraction' },
  dress:    { label: 'Dress & sarees',  group: 'market',   schema: 'TouristAttraction' },
  jewel:    { label: 'Jewellery & bangles', group: 'market', schema: 'TouristAttraction' },
  homeware: { label: 'Home & crafts',   group: 'market',   schema: 'TouristAttraction' },
  vegetable:{ label: 'Vegetable market', group: 'market',  schema: 'TouristAttraction' },
  meal:     { label: 'Meals',           group: 'eat',      schema: 'Restaurant' },
  sweet:    { label: 'Sweets & snacks', group: 'eat',      schema: 'FoodEstablishment' },
  drink:    { label: 'Drinks',          group: 'eat',      schema: 'FoodEstablishment' },
  stay:     { label: 'Stay',            group: 'stay',     schema: 'Hotel' },
  nature:   { label: 'Nature & falls',  group: 'trips',    schema: 'TouristAttraction' }
};

export const GROUPS = {
  eat:      { label: 'Eat & drink', icon: 'meal' },
  temple:   { label: 'Temples',     icon: 'temple' },
  heritage: { label: 'Heritage',    icon: 'heritage' },
  stay:     { label: 'Stays',       icon: 'stay' },
  market:   { label: 'Markets & shopping', icon: 'bag' },
  trips:    { label: 'Day trips (100 km)', icon: 'route' }
};

/**
 * Optional finer kinds on top of a place's type, so travellers can find museums, beaches or street food directly.
 * A kind keeps its place's type (a museum is still heritage, a beach still nature) and only changes the label and the sub-filter.
 */
export const KINDS = {
  museum:     { label: 'Museums',          one: 'Museum',          group: 'heritage', icon: 'museum' },
  archaeology:{ label: 'Archaeology',      one: 'Archaeological site', group: 'heritage', icon: 'archaeology' },
  beach:      { label: 'Beaches',          one: 'Beach',           group: 'trips',    icon: 'beach' },
  dam:        { label: 'Dams & lakes',     one: 'Dam & lake',      group: 'trips',    icon: 'dam' },
  streetfood: { label: 'Street food',      one: 'Street food',     group: 'eat',      icon: 'streetfood' },
  shopstreet: { label: 'Shopping streets', one: 'Shopping street', group: 'market',   icon: 'bag' }
};
/** The sub-filter key of a place: its kind when it has one, else its type. */
export const keyOf = (place) => place.kind || place.type;
/** A one-place label such as "Museum" or "Sweets & snacks". */
export const labelOf = (place) => (place.kind ? KINDS[place.kind].one : TYPES[place.type].label);
/** A plural sub-filter label for a key. */
export const keyLabel = (key) => (KINDS[key] ? KINDS[key].label : TYPES[key].label);
export const keyIcon = (key) => (KINDS[key] ? KINDS[key].icon : key);

export const groupOf = (place) => (place.trip ? 'trips' : TYPES[place.type].group);

/** Hot-linkable Wikimedia Commons thumbnail (redirects to upload.wikimedia.org). */
export function commonsImage(file, width = 960) {
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file.replace(/ /g, '_'))}?width=${width}`;
}
export function commonsPage(file) {
  return `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replace(/ /g, '_'))}`;
}

/** Image source for a place: a self-hosted copy (scripts/fetch-images.mjs) wins over the Commons link. */
export function imageSrc(place, width = 960, base = '') {
  if (!place.image) return null;
  if (place.image.local) return base + (width <= 480 && place.image.thumb ? place.image.thumb : place.image.local);
  return commonsImage(place.image.file, width);
}

// Places outside the Madurai region have approximate coordinates, so Google is asked for them by name and address.
const destination = (place) => (place.city ? encodeURIComponent(`${place.name}, ${place.address}`) : `${place.lat},${place.lng}`);
export function directionsUrl(place) {
  return `https://www.google.com/maps/dir/?api=1&destination=${destination(place)}`;
}
// Public-transport directions; Google Maps starts from the visitor's current location.
export function busUrl(place) {
  return `https://www.google.com/maps/dir/?api=1&destination=${destination(place)}&travelmode=transit`;
}

export function osmUrl(place) {
  return `https://www.openstreetmap.org/?mlat=${place.lat}&mlon=${place.lng}#map=17/${place.lat}/${place.lng}`;
}
