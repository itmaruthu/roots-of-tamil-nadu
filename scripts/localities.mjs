// The catalogue city is a trip gateway. Some postcodes and street addresses
// omit the administrative district or name a nearby city instead.
export const localities = new Map();
function district(id, towns) {
  for (const [key, town] of Object.entries(towns)) localities.set(key, {district:id, town});
}
district('sivaganga', {
  'kanadukathan-chettinad-palace':'Kanadukathan', 'athangudi-tiles':'Athangudi',
  'pillayarpatti-karpaga-vinayagar-temple':'Pillayarpatti', 'kundrakudi-murugan-temple':'Kundrakudi',
  'vettangudi-bird-sanctuary':'Kollukudipatti', 'kalayarkoil-temple':'Kalayarkoil',
  'sivaganga-palace':'Sivaganga', 'keeladi-museum':'Keeladi'
});
district('virudhunagar', {
  'srivilliputhur-andal-temple':'Srivilliputhur', 'thiruchuli-thirumeninathar-temple':'Thiruchuli',
  'ayyanar-falls':null
});
district('dindigul', {
  'dindigul-rock-fort':'Dindigul', 'palani-murugan-temple':'Palani',
  'kodaikanal':'Kodaikanal', 'sirumalai-hills':'Sirumalai'
});
district('pudukkottai', {
  'thirumayam-fort':'Thirumayam', 'sittanavasal-cave':'Sittanavasal', 'kodumbalur-moovar-koil':'Kodumbalur'
});
district('theni', {'suruli-falls':null});
district('kancheepuram', {
  'mangadu-kamakshi-amman-temple':'Mangadu', 'kailasanathar-temple-kanchipuram':'Kanchipuram',
  'kanchipuram-silk-street':'Kanchipuram'
});
district('chengalpattu', {
  'arignar-anna-zoo-vandalur':'Vandalur', 'ttdc-mamallapuram-beach-resort':'Mamallapuram',
  'mahabalipuram-shore-temple':'Mamallapuram'
});
district('tiruvallur', {'veeraraghava-perumal-tiruvallur':'Tiruvallur'});
district('nagapattinam', {'velankanni-basilica':'Velankanni'});
district('ariyalur', {'gangaikonda-cholapuram':'Gangaikonda Cholapuram'});
district('mayiladuthurai', {'tharangambadi-danish-fort':'Tharangambadi', 'poompuhar':'Poompuhar'});
district('ramanathapuram', {'ramalinga-vilasam':'Ramanathapuram'});
