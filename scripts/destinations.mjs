// Durations are editorial suggestions, never opening hours or transit estimates.
// Keep the stops in visiting order. Place IDs resolve against the public catalogue.
export const destinations = [
  {
    id:'madurai', name:'Madurai', ta:'மதுரை', district:'madurai', duration:'2 days',
    theme:'Temple streets and palace courtyards',
    intro:'Give the old city a morning of its own. Split the palace and Gandhi museum across two days if you want a slower trip with parents or children.',
    stops:[
      ['Day 1 · Morning','meenakshi-amman-temple','Pick one tower as your meeting point and photograph the street sign before you split up. Walk a short section of the outer streets to see how shops and flower sellers cluster around the gates.'],
      ['Day 1 · After lunch','thirumalai-nayakkar-mahal','Allow a separate ride to the palace. Look up at the arches from the courtyard, then compare the scale of the columns with the narrow streets you walked earlier.'],
      ['Day 2 · Morning','gandhi-memorial-museum','Set aside an unhurried morning for the galleries. If your return train is early, keep luggage at your accommodation and ask for a pickup time before going in.']
    ],
    domestic:'Coming by train with elders? Arrange a luggage drop first. Choose one temple entrance and a seated breakfast nearby. Keep the museum for the second morning if queues run long.',
    international:'Ask staff which areas you may enter and where to deposit belongings before joining a queue. A walk around the towers and a palace visit make a complete first day even without interior access.',
    question:'What can I see in Madurai in half a day?',
    answer:'Stay in the old city for the towers, a market walk and breakfast. Add the palace only after allowing for your return journey. Leave the museum for a longer stopover.',
    source:['Madurai district · Meenakshi temple','https://madurai.nic.in/tourist-place/sri-meenakshi-sundareswarar-temple/']
  },
  {
    id:'chettinad', name:'Chettinad', ta:'செட்டிநாடு', district:'sivaganga', duration:'1 day',
    theme:'Kanadukathan mansions and Athangudi tiles',
    intro:'Use Karaikudi as a base for a day in Sivaganga district. Pair a street walk in Kanadukathan with a prearranged tile workshop visit in Athangudi.',
    stops:[
      ['Morning','kanadukathan-chettinad-palace','Walk along the public street and compare the gates, raised verandas and rooflines. Look for the repeating patterns you might recognise in a tiled floor later. Treat house interiors as private.'],
      ['After lunch','athangudi-tiles','Ask a workshop in advance whether production will be running. If invited, watch how the maker sets out a pattern and ask how long a tile takes to finish. Agree on any demonstration fee before starting.'],
      ['Optional detour','pillayarpatti-karpaga-vinayagar-temple','If opening times and your return transport align, add a temple stop. Otherwise return to Karaikudi for a leisurely meal.']
    ],
    domestic:'From Madurai, compare a return cab quote including waiting time with a rail journey to Karaikudi and separate local rides. Book the last pickup before leaving town.',
    international:'Send the host a short message asking about language, group size and filming. If buying tiles, ask for a written packing and shipping quote separately from the item price.',
    question:'Can I visit Chettinad without booking a mansion tour?',
    answer:'Yes. Plan around public streets and architecture visible from outside. Confirm interior access with the property owner separately. A map pin is not permission to enter.',
    source:['Sivaganga district · Chettinad towns','https://sivaganga.nic.in/tourism/places-of-interest/']
  },
  {
    id:'chennai', name:'Chennai', ta:'சென்னை', district:'chennai', duration:'1 day',
    theme:'Mylapore, museum galleries and Marina Beach',
    intro:'Start among the streets of Mylapore, spend the middle of the day in Egmore and end at the Marina promenade. With a short layover, choose just one neighbourhood.',
    stops:[
      ['Morning','kapaleeshwarar-temple-mylapore','Walk around the tank and temple streets. Pause for breakfast nearby and look for the contrast between busy shopfronts and the quieter side lanes.'],
      ['Midday','government-museum-egmore','Choose one collection before you go. Ask which galleries are open and where to find the closest entrance. Leave room for lunch before crossing back towards the sea.'],
      ['Evening','marina-beach','Choose a landmark on the promenade for your pickup. If the group includes someone who finds sand difficult, keep the walk on the paved side.']
    ],
    domestic:'If you have a train to catch, choose the stop nearest your departure station last. For an Egmore departure, consider the coast first and finish at the museum.',
    international:'For an arrival day, save your hotel address in Tamil and English. Keep the museum optional after a long flight and ask your accommodation to help confirm the return pickup.',
    question:'Is one day enough for Chennai and Mamallapuram?',
    answer:'For this route, give Mamallapuram its own day. Combining it with all three city stops leaves little flexibility for traffic or a delayed arrival.',
    source:['Chennai district · Marina Beach','https://chennai.nic.in/tourist-place/marina/']
  },
  {
    id:'thanjavur', name:'Thanjavur', ta:'தஞ்சாவூர்', district:'thanjavur', duration:'1 day',
    theme:'Chola architecture, manuscripts and music',
    intro:'Spend a day comparing three forms of heritage in Thanjavur, from the stonework of the Big Temple to the palace collections and the craft of making a veena.',
    stops:[
      ['Morning','brihadeeswarar-temple-thanjavur','Begin with the long view across the courtyard. Then choose a single carving or inscription to study. Keep a shaded rest break before continuing.'],
      ['Late morning','thanjavur-palace-saraswathi-mahal','Ask at the entrance which sections and displays are accessible that day. Choose one gallery if you have limited time. Research access to manuscripts is a separate enquiry.'],
      ['Afternoon','veena-makers-south-main-street','Arrange a visit before going to a maker’s workspace. Ask which stage of the instrument you can see and whether photographs or recordings are welcome.']
    ],
    domestic:'For a family trip from Tiruchirappalli, decide on your return train first. If the visit runs late, keep the temple and palace together and move the instrument visit to another day.',
    international:'Look for both Tanjore and Thanjavur when comparing hotel addresses. Ask whether a guide can explain the inscriptions in your language and agree on the length of the walk.',
    question:'Which Chola temple should I add on a second day?',
    answer:'Try Airavatesvara at Darasuram, near Kumbakonam. Compare its sculpted details with the monumental scale of the Big Temple. Both belong to the UNESCO Great Living Chola Temples group.',
    source:['Thanjavur district · Big Temple','https://thanjavur.nic.in/tourist-place/big-brihadeeshwara-temple/']
  },
  {
    id:'kumbakonam', name:'Kumbakonam', ta:'கும்பகோணம்', district:'thanjavur', duration:'1 day',
    theme:'Temple tank, Darasuram and silk weaving',
    intro:'Base yourself in Kumbakonam for a town walk and an excursion to Darasuram. Choose a silk stop only if you can confirm a visit and a return ride.',
    stops:[
      ['Morning','mahamaham-tank','Use the tank as a landmark for meeting your group. Walk one side and notice how the streets lead away from the water. Leave the full circuit optional.'],
      ['Late morning','airavatesvara-temple-darasuram','Take a local ride to Darasuram. Look closely at the carved wheels and imagine the stone structure as a chariot. Ask which parts of the complex are open to visitors.'],
      ['Afternoon','thirubuvanam-silk','This is a separate outing from Darasuram. If you want to see weaving, confirm access to a working loom. A retail visit alone may only show finished saris.']
    ],
    domestic:'If shopping for an occasion, leave the afternoon free for comparing fabrics. Ask for the fibre composition, care instructions and an itemised bill before you buy.',
    international:'Save the temple name and Darasuram together in your map app. Ask a local guide to distinguish the stories carved in the stone from the rituals taking place today.',
    question:'Can I combine Darasuram with Thanjavur?',
    answer:'Yes. Use the morning for one temple and the afternoon for the other after checking access hours. Drop the silk visit and museum from that day.',
    source:['UNESCO · Great Living Chola Temples','https://whc.unesco.org/en/list/250/']
  },
  {
    id:'ooty', name:'Ooty', ta:'உதகமண்டலம்', district:'nilgiris', duration:'2 days',
    theme:'Garden walks, lakeside pauses and a hill railway',
    intro:'Keep the first day in Ooty town and give the Nilgiri Mountain Railway a flexible second day. This plan also works if train tickets are unavailable.',
    stops:[
      ['Day 1 · Morning','ooty-botanical-garden','Start at the lower paths. Agree on a turnaround point before climbing further. Ask staff about the gentlest route for a pushchair or a family member who prefers fewer steps.'],
      ['Day 1 · Afternoon','ooty-lake','Leave time for lunch before the lake. Check the current boating queue and charges before deciding between a ride and a lakeside break.'],
      ['Day 2','nilgiri-mountain-railway','Plan around the exact stations and departure printed on your ticket. Arrange the return journey independently if you booked a one-way ride. Without a ticket, try a shorter garden visit instead.']
    ],
    domestic:'If weekend traffic delays your arrival from the plains, move the garden to the following morning. Avoid scheduling a prepaid train ride immediately after a long road transfer.',
    international:'Ooty also appears as Udhagamandalam. Match the station, destination and travel date before booking. Carry a layer for cool evenings and check the forecast before committing to viewpoints.',
    question:'What if the weather hides the views in Ooty?',
    answer:'Stay close to town. Look for a garden walk during a dry spell or enquire about an indoor tea demonstration. Avoid a long detour for a viewpoint when visibility is poor.',
    source:['Nilgiris district · Botanical Garden','https://nilgiris.nic.in/tourist-place/botanical-garden/']
  },
  {
    id:'rameswaram', name:'Rameswaram', ta:'இராமேஸ்வரம்', district:'ramanathapuram', duration:'2 days',
    theme:'Island pilgrimage and the road to Dhanushkodi',
    intro:'Leave the first day open for the temple and waterfront. Reserve a separate morning for Dhanushkodi so a change in coastal access does not disrupt your pilgrimage.',
    stops:[
      ['Day 1 · Morning','agni-theertham','Start at the waterfront and identify a meeting place away from the busiest steps. Decide whether the group wants to observe or take part in rituals before joining any line.'],
      ['Day 1 · Temple visit','ramanathaswamy-temple','Ask the temple desk about the sequence of visits, clothing, lockers and any official fees. Allow a break for changing and meals before making further plans.'],
      ['Day 2 · Morning','dhanushkodi','Confirm road access locally before departure and agree on a return pickup. Follow posted restrictions. If access is closed, switch to the Abdul Kalam memorial after checking its hours.']
    ],
    domestic:'For a multigenerational pilgrimage, allow different groups to finish at different times. Keep a dry change of clothes handy and avoid tying a return train to a specific queue duration.',
    international:'Tell your guide if your interest is architecture or history. Ask which areas you may visit, and avoid photographing people at worship. The coastal route can be a separate excursion.',
    question:'Can I reach Dhanushkodi on the day I arrive?',
    answer:'Only plan it if local access is confirmed and you have enough daylight for a return journey. With a late arrival, keep the waterfront walk and go the following morning.',
    source:['Ramanathapuram district · Dhanushkodi','https://ramanathapuram.nic.in/tourist-place/dhanushkodi/']
  }
];
