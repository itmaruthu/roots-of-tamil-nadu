# Roots of Tamil Nadu · Five minutes to find home

Open the [rehearsal hub](http://127.0.0.1:8080/demo.html) for the presentation, fictional two-device scenario, simulated queue and host tools. Public account pages still connect to Supabase. Stay within the presentation controls during a rehearsal.

## Before the judges arrive

Run `npm start` from the project root. Open [the guided presentation](http://127.0.0.1:8080/?pitch=1) in a fresh Chrome window at 100% zoom. Open the offline HTML in a second tab. Use full screen, silence notifications and start a five-minute timer. The gold numbers are target start times. Advance with Next or →, go back with ←, exit with ×. Use the guide controls to stay in the simulation.

For a fresh replay, keep the server running and run `npm run test:demo` in another terminal with Playwright Chromium installed. Copy `.preview/Roots-offline.html` to the presentation laptop and a USB drive. The file contains its own screenshots and controls.

**Recovery drill** · If the server stops or a screen stalls, switch to the offline tab and press the current step number, 1–9. Say “I’m switching to a captured run of the same journey.” Use → to continue. The captured request screens already show the result of each click. No server, sign-in, microphone or Wi-Fi is needed for replay.

## 1 · 0:00–0:25 · Open on the temple

“Imagine your grandmother tells you the name of her village in Tamil. Years later, you’re in Singapore, trying to take your children there. You have a sound, a family story and five days. What would you type into a booking site? That’s where the Raman family’s journey begins.”

## 2 · 0:25–1:00 · Point to the Tamil clue and district

“Here’s the word the family remembers. கானாடுகாத்தான். We search a local directory of 15,640 village records from the 2011 Census. Look at the matches. Place names can repeat, spellings change, and district boundaries move. So we show the family the alternatives. A relative remembers Sivaganga. That gives them a lead they can check together. The family chooses Kanadukathan. Only they can confirm what it means to them.”

## 3 · 1:00–1:40 · Trace the five days

“The village now anchors the trip. We’ve filled in the family’s starting point and a temple clue for this example. Follow the days down the left. They arrive through Madurai, set aside time to get to the village, and leave room to meet people there. The children can see what they’ll do each day. Their parents have something concrete to share with relatives before they book. And if someone remembers another detail, they can revisit the plan.”

## 4 · 1:40–2:20 · Show the easy pace

“Now grandmother is coming too. The family wants temples and food in Madurai, with time to rest. Aatruppadai takes those interests and ranks places from our own catalogue. Here’s the two-day result. Count the stops. Two each day. The family can ask for a slower pace in conversation, or take these suggestions into the route planner. The recommendations run locally, so we can show this even if the venue’s internet drops. They should still check opening times before travelling.”

## 5 · 2:20–2:55 · Point to the extracted fields

“Who gets to welcome them? Meet Selvi, a cook near Madurai. She can describe her cooking in Tamil. For this room I’ve supplied a sample transcript. Watch what the app picks out beneath it. Her business name, village, hours and speciality become editable suggestions. She reviews them before applying. If her browser doesn’t support dictation, she can type in the same box.”

## 6 · 2:55–3:25 · Click Request a local host

“For the next three screens we’re using a simulation so nobody receives a test request. The family would like a village walk and help visiting their family temple. Here’s the moment they ask for a local host. The request is waiting. A suggested itinerary on its own doesn’t mean a person has promised to meet them.”

## 7 · 3:25–3:55 · Click Accept visit

“Now we’re looking through the eyes of an Ooru Nanbar, a local friend. The host checks the village and what the family wants to do. They can decide whether they’re available. I’ll accept. That change from requested to accepted is the first thing we can measure. We still need to follow up to learn whether the visit happened.”

## 8 · 3:55–4:30 · Point to the district totals

“Notice what disappeared when we moved to the district view. No family name. No contact details. One request, one acceptance, zero waiting. In the connected app, Supabase handles authentication and real-time updates. Imagine another district with many requests waiting. That gives the tourism team a practical question to investigate. Do we need more trained hosts there, or are families asking for something our current hosts can’t offer?”

## 9 · 4:30–5:00 · Leave the family postcard on screen

“We’re asking for a pilot in Sivaganga with ten local hosts and thirty families. We’ll follow up with both sides, measure completed visits and ask how much spending stayed with local businesses. For the Raman family, success is simpler. Next time their children hear Kanadukathan, they’ll remember someone who welcomed them there.”

Pause on the fictional postcard and read the child’s line aloud.

“Paati used to draw this street in the air. Today I walked it holding her hand.”

Leave the postcard on screen for questions. The judging view uses a fixed example. Keep personal notebooks locked and never use a real family’s photo or audio without their permission.

## Phase 6D · optional live two-device interlude

Use this in place of the simulated handoff when both devices have internet. Keep the nine-step replay open as backup. The handoff uses real Supabase Broadcast with fictional content. It writes no requests, accounts or spending.

1. Open [the judging room](http://127.0.0.1:8080/nanbar.html?judge=1#live-requests) on the presenter laptop. On the other device open the portable Ooru-Nanbar-Live.html in a browser. Both devices can also use the portable file. Use the Tamil switch before joining.
2. Start as traveller on the laptop. Enter its eight-character code on the other device and join as host. Wait for both devices to connect. Anyone with the room code can participate. Keep personal information out of the rehearsal.
3. Request a walk on the laptop. Accept and propose Saturday on the host device. Confirm on the laptop. Tell the judges you are advancing past the fictional visit. Mark it visited on the host device and confirm the sample ₹1,200 on the laptop.
4. Explain that the real flow requires an approved district host, a future time in India and completion from both participants. Spending is voluntary and self-reported. The judging room leaves live district figures unchanged.
5. If one browser closes, rejoin using the other device’s code. If both close, start a new room. To return to the guided pitch, advance through the clearly labelled simulation or jump to the closing slide of the offline replay.

Run `npm run judging` to rebuild the portable file in `.preview/`. The local server address works on the presenter computer only.
