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
      avoid: [2],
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
