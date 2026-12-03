/**
 * Ready-made days out by suburban train, MRTS and Metro, offered in "My <city> day".
 * Each step is a stop (a place id with a suggested time) or a train/walk leg between stops.
 * Journey times are typical off-peak figures from the timetables; check the departure board.
 */
export const TRAIN_DAYS = {
  chennai: [
    {
      id: 'mrts-temples-marina',
      name: 'Temples and the Marina by MRTS',
      sub: 'Triplicane, the beach and Mylapore on the elevated line',
      steps: [
        { leg: 'MRTS to Thiruvallikeni: from Chennai Beach or Park Town about 10 min, from Velachery about 25 min' },
        { id: 'ratna-cafe-triplicane', at: '7:30 am', note: 'Idli and sambar' },
        { id: 'parthasarathy-temple-triplicane', at: '8:30 am', note: 'Five minutes on foot' },
        { leg: 'Walk 1 km east down Bharathi Salai to the sea' },
        { id: 'marina-beach', at: '10 am', note: 'Before the sun gets hot' },
        { leg: 'MRTS Thiruvallikeni → Light House, one stop, 4 min; or walk along the beach' },
        { id: 'san-thome-basilica', at: '11:30 am', note: '850 m from Light House station' },
        { leg: 'MRTS Light House → Thirumylai, one stop; or walk 1.2 km west' },
        { id: 'karpagambal-mess-mylapore', at: '1 pm', note: 'Lunch by the temple' },
        { id: 'kapaleeshwarar-temple-mylapore', at: '4:30 pm', note: 'The temple reopens at 4' },
        { id: 'jannal-kadai-mylapore', at: '5:30 pm', note: 'Bajji from the window' },
        { leg: 'MRTS home from Thirumylai, 200 m from the tank' }
      ]
    },
    {
      id: 'south-line-zoo',
      name: 'Vandalur Zoo by the South line',
      sub: 'Lions and white tigers, then T. Nagar shopping on the way back',
      avoid: [2], avoidNote: 'Vandalur Zoo is shut on Tuesdays',
      steps: [
        { leg: 'South line to Vandalur: from Egmore about 50 min, from Mambalam about 40 min; trains every 10–15 min' },
        { id: 'arignar-anna-zoo-vandalur', at: '9 am', note: '1.4 km from the station: walk or a share auto. Go early, the loop is long' },
        { leg: 'South line Vandalur → Mambalam, about 40 min' },
        { id: 'ranganathan-street-t-nagar', at: '4:30 pm', note: '300 m from Mambalam station' },
        { id: 'pothys-t-nagar', at: '5:30 pm', note: 'Silks and everything else' },
        { id: 'murugan-idli-shop-t-nagar', at: '7:30 pm', note: 'Dinner, then the Metro from Teynampet or the train from Mambalam' }
      ]
    },
    {
      id: 'chengalpattu-heritage',
      name: 'World Heritage day via Chengalpattu',
      sub: 'The South line to Chengalpattu, then buses to the hill of kites and the Pallava shore',
      steps: [
        { leg: 'South line to Chengalpattu: from Egmore about 1 h 30 min; leave by 6:30 am' },
        { leg: 'Bus from Chengalpattu to Thirukalukundram, about 15 km, 30 min' },
        { id: 'thirukalukundram-vedagiriswarar', at: '9 am', note: '500 steps; the hill shrine shuts at 1 pm' },
        { leg: 'Bus to Mamallapuram, about 15 km, 30 min' },
        { id: 'mahabalipuram-shore-temple', at: '12 pm', note: 'Shore Temple, Arjuna\'s Penance and the five rathas' },
        { id: 'tiger-cave-saluvankuppam', at: '4 pm', note: '5 km north by auto' },
        { leg: 'Back: an ECR bus to Thiruvanmiyur and the MRTS, or the bus to Chengalpattu and the South line' }
      ]
    }
  ]
};

const S = (id, at, note) => ({ id, at, note });
const L = (leg) => ({ leg });

Object.assign(TRAIN_DAYS, {
  madurai: [
    {
      id: 'madurai-old-city', name: 'The old city on foot and by auto', sub: 'Meenakshi at dawn, the palace, meals and the Gandhi Museum', avoid: [0], avoidNote: 'the Gandhi Museum is shut on Sundays',
      steps: [
        L('Walk in from Periyar bus stand or Madurai Junction: the old city is about 1 km across'),
        S('meenakshi-amman-temple', '6 am', 'Before the crowds; phones and shoes at the counters'),
        S('murugan-idli-shop', '8 am', 'Idli with four chutneys'),
        S('pudhu-mandapam', '10 am', 'Tailors and brass opposite the east tower'),
        L('Walk about 1 km south-east'),
        S('thirumalai-nayakkar-mahal', '11 am', 'The great pillared hall'),
        S('jaya-vilas', '1 pm', 'Meals on a banana leaf'),
        L('Auto about 4 km across the Vaigai to Tamukkam'),
        S('gandhi-memorial-museum', '3 pm', 'The blood-stained cloth from 1948'),
        L('Auto back into town'),
        S('famous-jigarthanda', '5:30 pm', 'The cold drink of Madurai'),
        L('Walk back to the temple for the night palanquin procession at about 9 pm')
      ]
    },
    {
      id: 'madurai-hill-temples', name: 'Hill temples by town bus', sub: 'Thiruparankundram at dawn, then Alagar Kovil and Pazhamudircholai',
      steps: [
        L('Town bus from Periyar bus stand to Thiruparankundram, about 25 min'),
        S('thiruparankundram-murugan-temple', '7 am', 'The cave temple of Murugan'),
        L('Bus back to Periyar, then a bus from Mattuthavani to Alagar Kovil, about 1 h'),
        S('kallazhagar-temple-alagar-kovil', '11 am', 'Before the noon closing'),
        L('Temple van or a 4 km walk up the hill'),
        S('pazhamudircholai-murugan-temple', '12:30 pm', 'The sixth abode, in the forest'),
        L('Bus back to Mattuthavani, about 1 h'),
        S('konar-kadai', '7:30 pm', 'Kari dosai for dinner')
      ]
    }
  ],
  trichy: [
    {
      id: 'trichy-rock-island', name: 'Rock, island and river', sub: 'The Rockfort, Srirangam and Thiruvanaikaval by train, bus and auto',
      steps: [
        S('rockfort-ucchi-pillayar-temple', '7 am', 'About 400 steps; footwear at the base'),
        L('Walk down into the bazaar'),
        S('nsb-road-bazaar-trichy', '10 am', 'Silks and steel'),
        L('Train Tiruchchirappalli Fort → Srirangam, one stop, or a town bus, about 20 min'),
        S('srirangam-ranganathaswamy-temple', '11 am', 'Seven walls and 21 towers'),
        L('Auto 2 km to Thiruvanaikaval'),
        S('jambukeswarar-temple-thiruvanaikaval', '12:15 pm', 'The water lingam'),
        S('parthasarathy-vilas-thiruvanaikaval', '4 pm', 'Tiffin and coffee'),
        L('Town bus back across the Kaveri to the Chathram bus stand'),
        S('michaels-ice-cream-trichy', '7 pm', 'Ice cream to end the day')
      ]
    }
  ],
  thanjavur: [
    {
      id: 'thanjavur-chola-day', name: 'The Chola capital and Thiruvaiyaru', sub: 'The Big Temple, the palace and the musicians\' village by bus',
      steps: [
        L('Walk or take an auto from Thanjavur Junction or the old bus stand, about 1 km'),
        S('brihadeeswarar-temple-thanjavur', '7 am', 'The granite vimana in the morning light'),
        L('Walk about 1.5 km east into the fort'),
        S('thanjavur-palace-saraswathi-mahal', '9:30 am', 'The library is widely listed as shut on Wednesdays'),
        S('veena-makers-south-main-street', '11:30 am', 'Veenas carved from jackwood'),
        S('bombay-sweets-thanjavur', '12:30 pm', 'Something for the bus'),
        L('Bus from the old bus stand to Thiruvaiyaru, about 30 min'),
        S('thyagaraja-samadhi-thiruvaiyaru', '4 pm', 'The composer\'s shrine on the Kaveri'),
        L('Bus back to Thanjavur, about 30 min'),
        S('poompuhar-thanjavur', '7 pm', 'Thanjavur dolls and art plates')
      ]
    }
  ],
  kumbakonam: [
    {
      id: 'kumbakonam-darasuram-train', name: 'Darasuram and Swamimalai by train', sub: 'Two stops on the passenger train, then the temple town',
      steps: [
        L('Passenger train Kumbakonam → Darasuram, one stop, about 5 min; or a town bus, 4 km'),
        S('airavatesvara-temple-darasuram', '7 am', 'The Chola chariot in stone'),
        L('Train one more stop to Swamimalai, or a bus, 5 km'),
        S('swamimalai-murugan-temple', '9 am', 'Bronze casters on the way in'),
        L('Bus back to Kumbakonam, about 8 km'),
        S('sri-mangalambika-vilas-kumbakonam', '10:30 am', 'Degree coffee'),
        S('adi-kumbeswarar-temple', '11:15 am', 'The pot of creation'),
        S('sarangapani-temple', '11:40 am', 'The temple chariot in stone'),
        L('Temples close at noon: rest, they reopen about 4–4:30 pm'),
        S('nageswaran-temple-kumbakonam', '5 pm', 'Early Chola sculpture'),
        S('ramaswamy-temple-kumbakonam', '5:45 pm', 'The painted Ramayana'),
        S('mahamaham-tank', '7 pm', 'Lamps on the steps')
      ]
    }
  ],
  thoothukudi: [
    {
      id: 'thoothukudi-coast-bus', name: 'Tiruchendur and the pearl coast by bus', sub: 'Our Lady of Snows, Murugan on the shore, the Dasara goddess and Manapad',
      steps: [
        S('our-lady-of-snows-basilica', '7 am', 'Morning mass at the pearl-divers\' church'),
        L('Bus from the new bus stand to Tiruchendur, about 1 h'),
        S('tiruchendur-murugan-temple', '9 am', 'A bath in the sea first, as pilgrims do'),
        L('Bus south, about 13 km'),
        S('kulasekarapattinam-mutharamman-temple', '11:30 am', 'Busiest at Dasara'),
        L('Bus or auto about 8 km to Manapad'),
        S('manapad-holy-cross-church', '1 pm', 'The church on the cliff'),
        L('Bus back via Tiruchendur, about 1 h 30 min'),
        S('ganesh-bakery-thoothukudi', '6 pm', 'Thoothukudi macaroons')
      ]
    }
  ]
});
