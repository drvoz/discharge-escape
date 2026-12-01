# Erica's Interactive — EquIMED Discharge Escape Room

A live, team-based web game for the M1/M2 lunch and learn. Six teams of three keep **Darnell Vance**, a 54-year-old uninsured warehouse worker discharged from a Peoria ED, out of the hospital for 30 days on **$45 a month**. The team with the best score wins.

The app is a static site on **Firebase Hosting**, with **Firestore** for live data and **Firebase Auth** for login.

| Screen | URL | Who |
|---|---|---|
| Home | `/` | everyone |
| Team play | `/#/play/CODE` | students (phones or laptops) |
| Facilitator console | `/#/host` | course director (Google sign-in) |
| Projector leaderboard | `/#/board/CODE` | the room screen |

## How the game works

**Login.** Students enter the 5-character session code shown on the projector. They type their name and pick a team (1–6) and a role. Behind the scenes Firebase signs them in anonymously, so they need no account. The facilitator signs in with Google, and only emails listed in `src/config.js` and `firestore.rules` can open the console.

**Roles.** Every decision belongs to one role: **Clinician**, **Pharmacy & Budget** or **Navigator**. Only that teammate can lock it in, so all three students have to contribute. If nobody on a team holds a role, anyone on the team can cover its decisions.

**Run of show.** The facilitator advances the phases, and each one has an on-screen countdown:

| Phase | Min | Students |
|---|---|---|
| Lobby | – | join teams |
| Rapid Briefing | 4 | read the case file and mission |
| Round 1 · Baseline & Transit | 10 | 4 decisions: medical home, transit, oral meds, teaching priority |
| Curveball 1 · Pharmacy & Fridge | 8 | the envelope opens; 3 decisions: insulin, supplies, storage |
| Curveball 2 · Shift & Food Desert | 8 | the envelope opens; 3 decisions: appointment vs. shift, food, diet |
| Lightning Readouts | 6 | best workaround, unsolvable barrier, one workflow fix |
| EquIMED Takeaway | 4 | result, rank, three clinical pearls |

A decision can only be committed while its round is open, and once committed it is locked.

**Scoring (hybrid).**
- **Option points.** Each choice is worth a set number of points, and unsafe choices score negative. Teams see the consequence as soon as they lock a choice in.
- **Escape bonus, +25.** A team earns it by making all 10 decisions, keeping the total at $45 or less, and having no flags. The flags are *Unsafe choice*, *Job lost* and *No 7-day follow-up*.
- **Facilitator bonus, 0–10 per column.** The columns are R1, C1, C2 and Readout. Award these for justifications that name a real resource, such as a specific CityLink route, a Heartland site and its hours, or a pantry and its hours.
- **Ties** go to the team with the lower cost, then to the team that finished earlier.
- **Prerequisites.** Some options depend on an earlier choice. 340B pricing, for example, only applies if the team made Darnell an FQHC patient in Round 1. If the prerequisite isn't met, the option falls back to the retail price. This rewards teams that connect their decisions.

The best plan costs $37 and scores 162 before facilitator bonus. A second path, using a big-box generic list and a telehealth intake, also escapes.

## Editing the scenario

Everything students see is in **`src/scenario.js`**: the case, rounds, options, costs, points, feedback and pearls. Edit it and redeploy.

> **Prices, routes and hours are illustrative.** Before each session, check current CityLink fares and routes, Heartland Health Services sites and hours, pharmacy cash prices and pantry hours, then update the numbers. `npm test` checks the scenario's structure and confirms the best path still escapes.

## Rehearse with no setup (demo mode)

```bash
npm install
npm run dev          # http://localhost:5173
```

While `src/config.js` still says `REPLACE_ME`, the app runs in **demo mode**. Data stays in your browser, and separate tabs act as separate players. Open one tab on `#/host`; demo sign-in accepts any click. Then open a few tabs on `#/play/CODE` and one on `#/board/CODE`.

## Connect Firebase (about 10 minutes)

1. **Create the project.** Go to [console.firebase.google.com](https://console.firebase.google.com), choose **Add project** and name it, for example `equimed-escape`. Analytics is optional.
2. **Register a web app.** Open **Project settings → Your apps → Web (`</>`)** and register an app. Copy the `firebaseConfig` object into **`src/config.js`**.
3. **Turn on sign-in.** Under **Build → Authentication → Sign-in method**, enable **Anonymous** and **Google**.
4. **Create the database.** Under **Build → Firestore Database**, choose **Create database** in production mode. `us-central1` is fine.
5. **Check the facilitator emails.** Confirm your Google account email is in both `ADMIN_EMAILS` in `src/config.js` and `isAdmin()` in `firestore.rules`.
6. **Deploy:**
   ```bash
   npm install -g firebase-tools     # once
   firebase login
   firebase use --add                # pick your project, alias "default"
   npm run deploy                    # builds, then deploys hosting and firestore rules
   ```
7. **Open the site.** It's at `https://<project-id>.web.app`. Google sign-in works there automatically. To serve it from another domain, add that domain under **Authentication → Settings → Authorized domains**.

The Spark (free) plan easily covers a session of about 20 users.

### Test the security rules (optional, needs Java 11+)

```bash
npm run test:rules
```

This starts the Firestore emulator and checks three things: teams can only commit for their own team, only once and only while the round is open; teams can read only their own decisions; and only the facilitator can change phases, bonus points or the leaderboard.

## On the day

1. Open `/#/host`, sign in and choose **Create session**. Rename the teams if you like.
2. Put `/#/board/CODE` on the projector. It shows the join code and the joined count.
3. Students join. Press **Start** to move through each phase; the curveball envelopes open on everyone's screens at the same time.
4. During the readouts, choose **Review** on a team to read its justifications and answers, then enter bonus points. The leaderboard updates live.
5. **Reset game** clears all decisions, bonus points and readouts but keeps team members, so you can run it again. **New session** starts fresh with a new code.

## Project layout

```
src/scenario.js        game content (edit this)
src/scoring.js         scoring engine (pure functions, unit tested)
src/config.js          Firebase config, facilitator emails, team names
src/backend/           firebase.js (live) · local.js (demo) — same interface
src/views/             home · student · host · board
firestore.rules        security rules
test/                  scoring tests (npm test) · rules tests, rules.emulator.js (npm run test:rules)
```
