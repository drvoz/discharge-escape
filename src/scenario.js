// =============================================================================
// Erica's Interactive (EquIMED Discharge Escape Room) — scenario content
// -----------------------------------------------------------------------------
// This is the ONE file to edit as the course iterates. Everything students see
// (case, rounds, decisions, options, costs, points, feedback) lives here.
//
// PRICES, HOURS AND ROUTES ARE ILLUSTRATIVE. Verify current Peoria figures
// (CityLink fares/routes, Heartland Health Services sites/hours, pharmacy cash
// prices, pantry hours) before each session and update the numbers below.
//
// Option fields
//   id         unique within the decision
//   label      what students click
//   cost       dollars added to Darnell's 30-day budget
//   points     score for choosing it (negative = unsafe)
//   feedback   consequence shown after the team commits
//   risk       change to 30-day ED readmission risk (percentage points)
//   flags      any of: 'unsafe', 'jobLost', 'missedFollowUp'
//   requires   { decision, option(s) } — prerequisite choice made earlier
//   ifUnmet    overrides { cost, points, feedback, risk, flags } if requires is not met
// =============================================================================

export const BUDGET = 45;
export const ESCAPE_BONUS = 25;
export const BASE_RISK = 60; // starting 30-day readmission risk, %
export const MAX_FACILITATOR_BONUS = 10; // per round

export const ROLES = {
  clinician: {
    name: 'Clinician',
    blurb: 'Clinical safety: insulin, glucose, diet, teaching.',
  },
  pharmacy: {
    name: 'Pharmacy & Budget',
    blurb: 'Gets every prescription and supply under $45.',
  },
  navigator: {
    name: 'Navigator',
    blurb: 'Clinic access, CityLink routes, shift and food logistics.',
  },
};

export const PATIENT = {
  name: 'Darnell Vance',
  summary: '54-year-old man · South Side Peoria (61605, near Krause Ave & Griswold St)',
  discharge:
    'ED discharge Friday 4:00 PM. Treated for hypertensive urgency and severe hyperglycemia (HbA1c 10.4%, discharge BP 178/104). Stabilized with IV fluids and subcutaneous insulin; cleared for outpatient management.',
  work:
    'Full-time warehouse picker in East Peoria, 40 h/week at $15.50/h (about $2,480/month). Income is above Illinois Medicaid limits for a single adult. Employer insurance starts in 60 days.',
  transport: 'No car. Relies on CityLink buses or occasional rides from a coworker.',
  budget: 'Health budget: $45.00 per month after rent, utilities and child support for his teenage daughter.',
  orders: [
    'Lisinopril 20 mg PO daily',
    'Metformin ER 1000 mg PO daily',
    'Insulin glargine 20 units SC nightly + 30 pen needles',
    'Glucose meter + 60 test strips + lancets',
    'Primary care intake within 7 days; low-sodium, diabetic diet',
  ],
  mission:
    'Keep Darnell out of the OSF / Carle Health emergency department for 30 days, using real Peoria resources, without exceeding $45.',
};

// Phases run in this order. Facilitator advances them; decision rounds unlock
// when their phase is active. minutes drives the on-screen countdown.
export const PHASES = [
  { id: 'lobby', title: 'Lobby', minutes: 0, kind: 'lobby' },
  { id: 'brief', title: 'Rapid Briefing', minutes: 4, kind: 'brief' },
  { id: 'r1', title: 'Round 1 · Baseline & Transit', minutes: 10, kind: 'round' },
  { id: 'c1', title: 'Curveball 1 · Pharmacy & Fridge Crisis', minutes: 8, kind: 'round' },
  { id: 'c2', title: 'Curveball 2 · Shift & Food Desert Trap', minutes: 8, kind: 'round' },
  { id: 'readout', title: 'Lightning Readouts', minutes: 6, kind: 'readout' },
  { id: 'final', title: 'EquIMED Takeaway', minutes: 4, kind: 'final' },
];

export const ROUNDS = {
  r1: {
    intro:
      'Darnell walks out of the ED Friday at 4:00 PM. Build his baseline plan: a medical home within 7 days, a way to get there, his first prescriptions and the one thing he must understand tonight.',
    decisions: [
      {
        id: 'home',
        role: 'navigator',
        prompt: 'Where does Darnell get primary care within 7 days?',
        research: "Which Peoria clinics take uninsured patients on a sliding fee, and how fast can a new patient be seen?",
        links: [{ label: "Heartland Health Services", url: "https://www.google.com/search?q=Heartland+Health+Services+Peoria+new+patient+sliding+fee" }, { label: "Clinics near 61605", url: "https://www.google.com/maps/search/community+health+center+near+61605+Peoria+IL" }],
        options: [
          {
            id: 'fqhc',
            label: 'New-patient intake at a Heartland Health Services (FQHC) site, sliding-fee scale',
            cost: 10,
            points: 20,
            risk: -12,
            feedback:
              'A medical home. The sliding fee keeps the visit affordable and — crucially — makes him eligible for the FQHC’s 340B pharmacy pricing.',
          },
          {
            id: 'urgent',
            label: 'Follow-up visit at an urgent care clinic',
            cost: 95,
            points: 4,
            risk: -3,
            feedback: 'Seen quickly, but cash price wrecks the budget and there is no continuity for chronic disease.',
          },
          {
            id: 'ed',
            label: '“Come back to the ED if anything feels wrong”',
            cost: 0,
            points: 0,
            risk: 10,
            flags: ['missedFollowUp'],
            feedback: 'No follow-up is a plan to be readmitted. The ED becomes his primary care.',
          },
          {
            id: 'private',
            label: 'Private practice accepting new patients (first opening in 6 weeks)',
            cost: 0,
            points: 2,
            risk: 6,
            flags: ['missedFollowUp'],
            feedback: 'Six weeks misses the 7-day window — and his insurance hasn’t started yet.',
          },
        ],
      },
      {
        id: 'transit',
        role: 'navigator',
        prompt: 'How does he get from 61605 to that first visit?',
        research: "Name the CityLink route, the stop near Krause Ave & Griswold St, and the fare.",
        links: [{ label: "CityLink routes", url: "https://www.google.com/search?q=CityLink+Peoria+bus+routes+schedule" }, { label: "Transit directions", url: "https://www.google.com/maps/search/Krause+Ave+and+Griswold+St+Peoria+IL" }],
        options: [
          {
            id: 'citylink',
            label: 'CityLink fixed-route bus — team names the route and checks the timetable',
            cost: 2,
            points: 10,
            risk: -3,
            feedback: 'Cheap and reliable if you know the route and the hours. Name it in your note for bonus points.',
          },
          {
            id: 'coworker',
            label: 'Ride from his coworker',
            cost: 0,
            points: 4,
            feedback: 'Free — until the coworker can’t make it. Plans built on favors need a backup.',
          },
          {
            id: 'rideshare',
            label: 'Rideshare both ways',
            cost: 24,
            points: 2,
            feedback: 'Works, but $24 is more than half his monthly budget.',
          },
          {
            id: 'nemt',
            label: 'Medicaid non-emergency medical transport',
            cost: 0,
            points: 0,
            risk: 4,
            flags: ['missedFollowUp'],
            feedback: 'He isn’t on Medicaid — his income is above the limit. The ride never comes.',
          },
        ],
      },
      {
        id: 'oralmeds',
        role: 'pharmacy',
        prompt: 'Where does he fill lisinopril and metformin ER?',
        research: "Compare cash prices for a 30-day supply. Does choosing a medical home first change the price?",
        links: [{ label: "GoodRx: lisinopril", url: "https://www.google.com/search?q=GoodRx+lisinopril+20+mg+Peoria" }, { label: "GoodRx: metformin ER", url: "https://www.google.com/search?q=GoodRx+metformin+ER+1000+mg+Peoria" }],
        options: [
          {
            id: '340b',
            label: 'FQHC 340B in-house pharmacy',
            cost: 6,
            points: 12,
            risk: -4,
            requires: { decision: 'home', option: 'fqhc' },
            feedback: '340B pricing as an established FQHC patient — the cheapest reliable source.',
            ifUnmet: {
              cost: 26,
              points: 2,
              risk: 0,
              feedback: 'He isn’t an FQHC patient, so 340B pricing doesn’t apply. He pays cash with a coupon instead.',
            },
          },
          {
            id: 'bigbox',
            label: 'Big-box store generic discount list',
            cost: 8,
            points: 10,
            risk: -4,
            feedback: 'Low-cost generic lists cover both drugs for a few dollars each.',
          },
          {
            id: 'retail',
            label: 'Nearest retail pharmacy with a discount coupon',
            cost: 26,
            points: 3,
            risk: -2,
            feedback: 'Coupons help, but $26 for two generics is a poor use of $45.',
          },
          {
            id: 'skipmet',
            label: 'Fill lisinopril only; metformin can wait until insurance starts',
            cost: 4,
            points: -5,
            risk: 8,
            flags: ['unsafe'],
            feedback: 'With an A1c of 10.4%, delaying metformin for 60 days is unsafe.',
          },
        ],
      },
      {
        id: 'teaching',
        role: 'clinician',
        prompt: 'What is the single most important teaching point before he leaves tonight?',
        research: "He is going home alone on insulin for the first time. What could hurt him tonight?",
        links: [{ label: "Hypoglycemia basics", url: "https://www.google.com/search?q=hypoglycemia+15-15+rule+ADA" }],
        options: [
          {
            id: 'hypo',
            label: 'Recognize and treat low blood sugar (new insulin start)',
            cost: 0,
            points: 10,
            risk: -5,
            feedback: 'Right priority: a new insulin user alone at night must know hypoglycemia signs and the 15-15 rule.',
          },
          {
            id: 'sodium',
            label: 'Detailed sodium targets for his diet',
            cost: 0,
            points: 4,
            feedback: 'Important, but not the most dangerous gap tonight.',
          },
          {
            id: 'exercise',
            label: 'Start a daily walking program',
            cost: 0,
            points: 2,
            feedback: 'Good long-term advice; not the priority on day one.',
          },
          {
            id: 'feel',
            label: 'Take insulin only when his sugar “feels high”',
            cost: 0,
            points: -10,
            risk: 12,
            flags: ['unsafe'],
            feedback: 'Unsafe. Basal insulin is taken every night regardless of how he feels.',
          },
        ],
      },
    ],
  },

  c1: {
    envelope: 'Envelope 1 · Minute 14',
    intro:
      'THE COUNTER SHOCK: even with a discount coupon, his insulin glargine pen and pen needles ring up at $98.00 cash — more than double his budget. THE STORAGE FAILURE: that night his old mini-fridge is barely cooling (48–55°F). He panics that his insulin has spoiled.',
    decisions: [
      {
        id: 'insulin',
        role: 'pharmacy',
        prompt: 'Fix the budget: how does Darnell get his insulin and needles?',
        research: "Find a way to get insulin plus needles that leaves room in $45 for everything else.",
        links: [{ label: "340B at FQHCs", url: "https://www.google.com/search?q=340B+pharmacy+FQHC+insulin+uninsured" }, { label: "$35 insulin programs", url: "https://www.google.com/search?q=insulin+glargine+$35+cash+price+program" }, { label: "Store-brand NPH", url: "https://www.google.com/search?q=ReliOn+NPH+insulin+vial+price" }],
        options: [
          {
            id: '340b',
            label: 'Insulin glargine + pen needles through the FQHC 340B pharmacy',
            cost: 12,
            points: 20,
            risk: -10,
            requires: { decision: 'home', option: 'fqhc' },
            feedback: 'Same prescribed insulin, a fraction of the price. The medical home pays off.',
            ifUnmet: {
              cost: 98,
              points: 0,
              risk: 0,
              feedback: 'He isn’t an FQHC patient — the 340B pharmacy can’t fill it. He’s back at $98.',
            },
          },
          {
            id: 'cap',
            label: 'Manufacturer $35/month cash-price program + store-brand pen needles',
            cost: 43,
            points: 12,
            risk: -8,
            feedback: 'Affordable insulin on its own, but $43 leaves almost nothing for anything else.',
          },
          {
            id: 'nph',
            label: 'Prescriber-approved switch to store-brand human NPH insulin vial + syringes',
            cost: 33,
            points: 10,
            risk: -5,
            feedback:
              'Cheaper, but NPH peaks — dosing has to change and hypoglycemia risk rises. Needs the prescriber, a new plan and more teaching.',
          },
          {
            id: 'stretch',
            label: 'Pay $98 once and stretch the pen by skipping doses',
            cost: 98,
            points: -10,
            risk: 15,
            flags: ['unsafe'],
            feedback: 'Unsafe and still over budget. Rationing insulin is a classic path back to the ED.',
          },
        ],
      },
      {
        id: 'supplies',
        role: 'pharmacy',
        prompt: 'Glucose meter, 60 test strips and lancets?',
        research: "Price a meter and 60 strips. Can his clinic supply them?",
        links: [{ label: "Store-brand meter + strips", url: "https://www.google.com/search?q=ReliOn+glucose+meter+test+strips+price" }],
        options: [
          {
            id: 'fqhc',
            label: 'Meter and strips through the FQHC (340B / clinic-supplied)',
            cost: 5,
            points: 10,
            risk: -3,
            requires: { decision: 'home', option: 'fqhc' },
            feedback: 'Covered through his medical home.',
            ifUnmet: { cost: 60, points: 1, risk: 0, feedback: 'Not an FQHC patient — he buys a brand-name kit at retail instead.' },
          },
          {
            id: 'storebrand',
            label: 'Store-brand meter + two vials of strips',
            cost: 18,
            points: 8,
            risk: -3,
            feedback: 'Store-brand systems are accurate and cheap — but $18 adds up.',
          },
          {
            id: 'brand',
            label: 'Brand-name meter kit at a retail pharmacy',
            cost: 60,
            points: 1,
            feedback: 'Accurate, and unaffordable.',
          },
          {
            id: 'none',
            label: 'Skip home glucose testing for now',
            cost: 0,
            points: -5,
            risk: 8,
            flags: ['unsafe'],
            feedback: 'A new insulin user with no way to check for lows is unsafe.',
          },
        ],
      },
      {
        id: 'storage',
        role: 'clinician',
        prompt: 'Fix the storage: what do you tell Darnell about the insulin in his 48–55°F fridge?',
        research: "Look up the in-use storage rules on the insulin's label: temperature range and how many days it lasts once opened.",
        links: [{ label: 'Insulin storage (FDA)', url: 'https://www.google.com/search?q=FDA+insulin+storage+room+temperature+28+days' }],
        options: [
          {
            id: 'keep',
            label:
              'Keep using it. Opened insulin is stable at room temperature (up to 86°F) for its in-use period (28 days for glargine). Write the open date on it; never freeze it; keep it out of heat and sunlight.',
            cost: 0,
            points: 15,
            risk: -5,
            feedback: 'Correct. 48–55°F is cooler than room temperature; the insulin is fine. The clock is the 28-day in-use limit, not the fridge.',
          },
          {
            id: 'toss',
            label: 'Throw it all away and buy new insulin',
            cost: 0,
            points: 0,
            risk: 6,
            feedback: 'Wrong, and he can’t afford a replacement — he goes without insulin.',
          },
          {
            id: 'freeze',
            label: 'Move it to the freezer compartment to keep it cold',
            cost: 0,
            points: -10,
            risk: 10,
            flags: ['unsafe'],
            feedback: 'Unsafe. Frozen insulin is destroyed and must be discarded.',
          },
          {
            id: 'car',
            label: 'Keep it with him in his work bag at all times',
            cost: 0,
            points: 3,
            feedback: 'Portable, but a hot bag or car can exceed 86°F. Storage instructions need to be specific.',
          },
        ],
      },
    ],
  },

  c2: {
    envelope: 'Envelope 2 · Minute 22',
    intro:
      'THE JOB ULTIMATUM: Darnell works 2nd shift (2:30–11:00 PM) in East Peoria and is in his 90-day probation — one missed or late shift means automatic termination. His intake was auto-scheduled for Tuesday at 3:00 PM. Late-night buses back from East Peoria are sparse. THE 61605 GROCERY GAP: $12 left in his food stretch budget this week, no car, and only corner stores within a 10-minute walk.',
    decisions: [
      {
        id: 'appointment',
        role: 'navigator',
        prompt: 'Save his job and his appointment.',
        research: "Find a clinic site with morning hours and a bus trip that gets him to East Peoria before 2:30 PM.",
        links: [{ label: "Heartland sites and hours", url: "https://www.google.com/search?q=Heartland+Health+Services+Peoria+locations+hours" }, { label: "Peoria to East Peoria by bus", url: "https://www.google.com/maps/search/East+Peoria+IL+from+Peoria+IL+transit" }],
        options: [
          {
            id: 'morning',
            label: 'Call to rebook a morning slot at an FQHC site and map a morning CityLink route there and back before 2:30 PM',
            cost: 2,
            points: 15,
            risk: -8,
            feedback: 'Job and appointment both kept. Name the site, the route and the times in your note for bonus points.',
          },
          {
            id: 'tele',
            label: 'Ask for a morning telehealth intake now, in-person labs and vitals within two weeks',
            cost: 0,
            points: 12,
            risk: -6,
            feedback: 'Smart workaround — he keeps his shift. He still needs an in-person BP check and labs.',
          },
          {
            id: 'calloff',
            label: 'Keep the 3:00 PM slot and call off work that day',
            cost: 0,
            points: 0,
            risk: 5,
            flags: ['jobLost'],
            feedback: 'He is terminated under probation rules. Employer insurance — 60 days away — is gone too.',
          },
          {
            id: 'skip',
            label: 'Skip the appointment; he’ll reschedule after probation',
            cost: 0,
            points: 0,
            risk: 10,
            flags: ['missedFollowUp'],
            feedback: 'No primary care for three months on a new insulin regimen.',
          },
        ],
      },
      {
        id: 'food',
        role: 'navigator',
        prompt: 'Solve food access with $12 left this week.',
        research: "Name a pantry or produce distribution he can reach by bus, with hours that fit his mornings.",
        links: [{ label: "Food pantries near 61605", url: "https://www.google.com/maps/search/food+pantry+near+61605+Peoria+IL" }, { label: "Peoria Friendship House", url: "https://www.google.com/search?q=Peoria+Friendship+House+food+pantry+hours" }],
        options: [
          {
            id: 'pantry',
            label: 'Bus-accessible food pantry or produce distribution with morning hours (team names it and its hours)',
            cost: 0,
            points: 15,
            risk: -5,
            feedback: 'Free fresh food that fits his mornings. Name the resource and hours for bonus points.',
          },
          {
            id: 'grocery',
            label: 'Two-bus trip to a full-service grocery store',
            cost: 4,
            points: 8,
            risk: -2,
            feedback: 'Good food, but it eats a morning and bus fare. (Fare counted; groceries come from his weekly food money.)',
          },
          {
            id: 'corner',
            label: 'Corner convenience store within walking distance',
            cost: 0,
            points: 2,
            risk: 4,
            feedback: 'Close, but mostly processed, high-sodium, high-sugar options.',
          },
          {
            id: 'fastfood',
            label: 'Dollar menu near the warehouse during his break',
            cost: 0,
            points: 0,
            risk: 6,
            feedback: 'Cheapest calories, worst sodium and glucose load.',
          },
        ],
      },
      {
        id: 'diet',
        role: 'clinician',
        prompt: 'What diet guidance actually fits his life?',
        research: "What can he really eat from a pantry and $12 a week that is low in sodium and carbs?",
        links: [{ label: "Diabetes plate method", url: "https://www.google.com/search?q=diabetes+plate+method+ADA" }, { label: "Low-sodium canned foods", url: "https://www.google.com/search?q=rinse+canned+beans+reduce+sodium" }],
        options: [
          {
            id: 'plate',
            label: 'Plate method; rinse canned beans and vegetables to cut sodium; water instead of sugary drinks; a pantry-friendly shopping list',
            cost: 0,
            points: 10,
            risk: -4,
            feedback: 'Practical, low-cost and matched to pantry food.',
          },
          {
            id: 'strict',
            label: 'Strict 1,200-calorie meal plan with fresh fish and vegetables',
            cost: 0,
            points: 2,
            feedback: 'Textbook, but not achievable on $12 a week from a corner store.',
          },
          {
            id: 'sugar',
            label: '“Just avoid sugar”',
            cost: 0,
            points: 3,
            feedback: 'Misses sodium entirely, and carbohydrates beyond sugar.',
          },
          {
            id: 'fast',
            label: 'Skip meals on workdays to keep glucose down',
            cost: 0,
            points: -10,
            risk: 10,
            flags: ['unsafe'],
            feedback: 'Unsafe on insulin — a recipe for hypoglycemia on a warehouse floor.',
          },
        ],
      },
    ],
  },
};

// Shown to students before and during the game.
export const HOW_TO_PLAY = [
  { title: 'Read the case', body: 'Darnell was just discharged from the ED. Your team plans his next 30 days.' },
  { title: 'Research', body: 'Each round asks questions about real Peoria resources. Use your phone or laptop: bus routes, clinics, pharmacy prices, pantries.' },
  { title: 'Decide together', body: 'Every question belongs to one role. Talk it through as a team; the student with that role picks the answer and locks it in.' },
  { title: 'Justify it', body: 'In the note, name the exact clinic, bus route, hours or price you found. The facilitator gives bonus points for specifics.' },
  { title: 'Stay under $45', body: 'Every choice costs money and changes his risk of returning to the ED. Unsafe choices lose points.' },
];

export const SCORING_TEXT = [
  'Each answer earns points; unsafe answers lose points.',
  '+25 if you answer every question, stay at $45 or less, and get no red flags.',
  'Up to +10 a round from the facilitator for naming exact resources.',
];

// Free-text prompts collected during the readout phase. Facilitator awards
// the readout bonus after reading them.
export const READOUT_PROMPTS = [
  { id: 'workaround', label: 'Your best local workaround' },
  { id: 'barrier', label: 'Your biggest unsolvable barrier' },
  { id: 'fix', label: 'One workflow fix a Peoria clinic could adopt tomorrow' },
];

// Bonus columns the facilitator can award (0–MAX_FACILITATOR_BONUS each)
export const BONUS_ROUNDS = [
  { id: 'r1', label: 'R1' },
  { id: 'c1', label: 'C1' },
  { id: 'c2', label: 'C2' },
  { id: 'readout', label: 'Readout' },
];

export const PEARLS = [
  {
    title: '340B pricing',
    body: 'Becoming an FQHC patient unlocked sliding-fee visits and 340B pharmacy prices — the medical home was the key to the whole budget.',
  },
  {
    title: '28-day insulin stability',
    body: 'Opened insulin is stable at room temperature (up to 86°F) for its in-use period. Heat and freezing ruin it; a cool fridge does not.',
  },
  {
    title: 'The Medicaid cliff',
    body: 'At about $2,480/month Darnell earns too much for Illinois Medicaid and is still 60 days from employer coverage. That gap is where readmissions happen.',
  },
];
