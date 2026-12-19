// Names families actually use for "where we come from", mapped to today's 38 districts.
// Old family papers, passports and ship records use the Madras Presidency names (Tanjore, Ramnad,
// Tinnevelly…), and most of those districts were later split. A family may also only know a town
// (Karaikudi) or a region (Chettinad). Each entry: [the name people type, [district ids], note].
// When a name maps to several districts, the visitor picks one; the note says why there is a choice.
export const OLD_NAMES = [
  // Madras Presidency districts, and the districts carved out of them since
  ['Madras', ['chennai'], 'old name of Chennai'],
  ['Chingleput', ['chengalpattu', 'kancheepuram', 'tiruvallur'], 'old Chingleput district'],
  ['North Arcot', ['vellore', 'tiruvannamalai', 'ranipet', 'tirupathur'], 'old North Arcot district'],
  ['South Arcot', ['cuddalore', 'viluppuram', 'kallakurichi'], 'old South Arcot district'],
  ['Tanjore', ['thanjavur', 'tiruvarur', 'nagapattinam', 'mayiladuthurai'], 'old Tanjore district'],
  ['Trichinopoly', ['tiruchirappalli', 'karur', 'perambalur', 'ariyalur'], 'old Trichinopoly district'],
  ['Madura', ['madurai', 'dindigul', 'theni'], 'old Madura district'],
  ['Ramnad', ['ramanathapuram', 'sivaganga', 'virudhunagar'], 'old Ramnad district'],
  ['Tinnevelly', ['tirunelveli', 'thoothukudi', 'tenkasi'], 'old Tinnevelly district'],
  ['Salem (old district)', ['salem', 'namakkal', 'dharmapuri', 'krishnagiri'], 'old Salem district'],
  ['Coimbatore (old district)', ['coimbatore', 'tiruppur', 'erode'], 'old Coimbatore district'],
  ['Periyar district', ['erode'], 'Erode was called Periyar district, 1979–1996'],
  ['Kamarajar district', ['virudhunagar'], 'Virudhunagar\u2019s name in the 1980s and 90s'],
  ['Pasumpon Muthuramalinga Thevar district', ['sivaganga'], 'Sivaganga\u2019s name in the 1980s and 90s'],
  ['Chidambaranar district', ['thoothukudi'], 'Thoothukudi\u2019s name in the 1980s and 90s'],
  ['Pudukkottai State', ['pudukkottai'], 'the princely state, now Pudukkottai district'],
  ['Travancore (south)', ['kanniyakumari'], 'the Tamil south of Travancore, now Kanniyakumari'],
  // Other spellings of today's districts
  ['Tuticorin', ['thoothukudi'], 'Thoothukudi'], ['Trichy', ['tiruchirappalli'], 'Tiruchirappalli'], ['Tiruchi', ['tiruchirappalli'], 'Tiruchirappalli'],
  ['Kanyakumari', ['kanniyakumari'], 'Kanniyakumari'], ['Cape Comorin', ['kanniyakumari'], 'Kanniyakumari'],
  ['Kanchipuram', ['kancheepuram'], 'Kancheepuram'], ['Conjeevaram', ['kancheepuram'], 'Kancheepuram'],
  ['Villupuram', ['viluppuram'], 'Viluppuram'], ['Thiruvallur', ['tiruvallur'], 'Tiruvallur'], ['Thiruvarur', ['tiruvarur'], 'Tiruvarur'],
  ['Thiruvannamalai', ['tiruvannamalai'], 'Tiruvannamalai'], ['Thirunelveli', ['tirunelveli'], 'Tirunelveli'], ['Nellai', ['tirunelveli'], 'Tirunelveli'],
  ['Tirupur', ['tiruppur'], 'Tiruppur'], ['Tirupattur', ['tirupathur'], 'Tirupathur'], ['Mayavaram', ['mayiladuthurai'], 'Mayiladuthurai'],
  ['Negapatam', ['nagapattinam'], 'Nagapattinam'], ['Sivagangai', ['sivaganga'], 'Sivaganga'], ['Pudukottai', ['pudukkottai'], 'Pudukkottai'],
  ['Ooty', ['nilgiris'], 'The Nilgiris'], ['Ootacamund', ['nilgiris'], 'The Nilgiris'], ['Nilgiris', ['nilgiris'], 'The Nilgiris'],
  ['Kovai', ['coimbatore'], 'Coimbatore'], ['Thanjai', ['thanjavur'], 'Thanjavur'],
  // Towns and regions families remember
  ['Chettinad', ['sivaganga', 'pudukkottai'], 'the Chettinad villages lie in Sivaganga and Pudukkottai'],
  ['Karaikudi', ['sivaganga'], 'town in Sivaganga'], ['Devakottai', ['sivaganga'], 'town in Sivaganga'], ['Kanadukathan', ['sivaganga'], 'village in Sivaganga'],
  ['Kumbakonam', ['thanjavur'], 'town in Thanjavur'], ['Pattukkottai', ['thanjavur'], 'town in Thanjavur'], ['Mannargudi', ['tiruvarur'], 'town in Tiruvarur'],
  ['Chidambaram', ['cuddalore'], 'town in Cuddalore'], ['Vriddhachalam', ['cuddalore'], 'town in Cuddalore'],
  ['Sivakasi', ['virudhunagar'], 'town in Virudhunagar'], ['Rajapalayam', ['virudhunagar'], 'town in Virudhunagar'],
  ['Srivilliputhur', ['virudhunagar'], 'town in Virudhunagar'], ['Aruppukottai', ['virudhunagar'], 'town in Virudhunagar'],
  ['Palani', ['dindigul'], 'town in Dindigul'], ['Kodaikanal', ['dindigul'], 'town in Dindigul'], ['Pollachi', ['coimbatore'], 'town in Coimbatore'],
  ['Hosur', ['krishnagiri'], 'town in Krishnagiri'], ['Kovilpatti', ['thoothukudi'], 'town in Thoothukudi'], ['Tiruchendur', ['thoothukudi'], 'town in Thoothukudi'],
  ['Nagercoil', ['kanniyakumari'], 'town in Kanniyakumari'], ['Paramakudi', ['ramanathapuram'], 'town in Ramanathapuram'],
  ['Rameswaram', ['ramanathapuram'], 'town in Ramanathapuram'], ['Velankanni', ['nagapattinam'], 'town in Nagapattinam'],
  ['Gobichettipalayam', ['erode'], 'town in Erode'], ['Ambur', ['tirupathur'], 'town in Tirupathur'], ['Vaniyambadi', ['tirupathur'], 'town in Tirupathur'],
  ['Arakkonam', ['ranipet'], 'town in Ranipet'], ['Gudiyatham', ['vellore'], 'town in Vellore'], ['Tindivanam', ['viluppuram'], 'town in Viluppuram'],
  ['Melur', ['madurai'], 'town in Madurai'], ['Usilampatti', ['madurai'], 'town in Madurai'], ['Thirumangalam', ['madurai'], 'town in Madurai']
];

/**
 * Options for a district type-and-select field: today's districts, then every old name or town.
 * An old name that maps to several districts gives one option per district ("Ramnad → Sivaganga").
 * `to` is the district name written into the field once an option is picked.
 */
export function districtOptions(districts) {
  const byId = new Map(districts.map((d) => [d.id, d]));
  const own = districts.map((d) => ({ v: d.name, hint: d.ta, id: d.id }));
  const old = OLD_NAMES.flatMap(([name, ids, note]) => ids.filter((id) => byId.has(id)).map((id) => ids.length > 1
    ? { v: `${name} → ${byId.get(id).name}`, hint: note, id, to: byId.get(id).name, alias: name }
    : { v: name, hint: note === byId.get(id).name ? `now ${note}` : note, id, to: byId.get(id).name, alias: name }));
  return [...own, ...old];
}
