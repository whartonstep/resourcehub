// STEP events, shared by two sites:
//  - the internal resource hub (whartonstep.github.io/resourcehub)
//  - the public events page (whartonstep.github.io), which loads this file from the hub
// Events can be edited by hand here, or from the Edit button on the hub (the event editor Worker in editor/).
//
// Public page rules: it shows events with stage 3 or higher that have a date, unless public: false.
// It never shows `note` or the stage bar. Links marked 'internal' as a third item stay on the hub only.

const STAGES = ['Idea', 'Planning', 'Date set', 'Location set', 'Finalized'];
const COMMITTEES = { ap: 'A&amp;P', social: 'Social', ce: 'CE', mentorship: 'Mentorship', marketing: 'Marketing', internal: 'Internal', directors: 'Directors' };
// PROGRAMS must stay STRICT JSON (double quotes, no trailing commas, no variables or code), because the event editor reads and rewrites it.
// Each event has an `id`; keep it when editing by hand.
const PROGRAMS = [
  {
    "id": "2026-10-14-blackstone-office-hours",
    "title": "Blackstone Office Hours",
    "committee": "ap",
    "stage": 5,
    "when": "Wed, Oct 14, 6–7 pm",
    "date": "2026-10-14",
    "note": "JMHH F45. For second-years. RJ Sylak, a former Blackstone intern who received a return offer, talks through his internship and how he approached BX recruiting. Bring questions!",
    "who": "Second-years",
    "where": "JMHH F45",
    "what": "Office hours on the Blackstone internship and BX recruiting",
    "why": "Hear how a former Blackstone intern with a return offer approached recruiting",
    "blurb": "RJ Sylak, a former Blackstone intern who received a return offer, will talk through his internship experience and how he approached BX recruiting. Bring questions!"
  },
  {
    "id": "2026-10-14-introduction-to-service",
    "title": "Introduction to Service",
    "committee": "ce",
    "stage": 5,
    "when": "Wed, Oct 14, 6 pm",
    "date": "2026-10-14",
    "note": "JMHH F50. Hear from Civic House, Nonprofit Connect, the Netter Center, and CWiC about service opportunities at Penn.",
    "where": "JMHH F50",
    "what": "An intro to service opportunities at Penn",
    "why": "Learn the many ways to get involved with Penn’s community",
    "blurb": "Join STEP CE to learn about the many ways to get involved with Penn’s community. Hear from partner organizations including Civic House, Nonprofit Connect, the Netter Center, and CWiC, and discover on-campus service opportunities available!"
  },
  {
    "id": "2026-10-22-fearless-in-pink",
    "title": "Fearless in Pink",
    "committee": "ce",
    "stage": 5,
    "when": "Thu, Oct 22, 6:30 pm",
    "date": "2026-10-22",
    "note": "JMHH F90. Games plus a women’s health seminar for Breast Cancer Awareness Month. Wear pink!",
    "who": "The Wharton and broader Penn community",
    "where": "JMHH F90",
    "what": "Games plus a women’s health seminar on breast cancer screening and prevention",
    "why": "Community, education, and celebration for Breast Cancer Awareness Month",
    "blurb": "Fearless in Pink brings together community, education, and celebration for Breast Cancer Awareness Month. The evening pairs games and a social atmosphere with a substantive women’s health seminar on breast cancer screening and prevention. Wear pink for bonus points! Open to the Wharton and broader Penn community."
  },
  {
    "id": "2026-11-05-philly-trek-five-below",
    "title": "Philly Trek: Five Below",
    "committee": "ap",
    "stage": 5,
    "when": "Thu, Nov 5, 12–3 pm",
    "date": "2026-11-05",
    "note": "For first- and second-years. Final attendee list out by Wed, Nov 4.",
    "who": "First- and second-years",
    "where": "Five Below, Philadelphia",
    "what": "A trek to the Philly-headquartered retailer with 2,000+ stores",
    "why": "See how a fast-growing public company picks products and decides where to grow",
    "blurb": "Curious what it’s really like inside a 100+ year old holding company or a fast-growing Philly retailer? Pick your trek (or sign up for both!) for a chance to explore TouchPoint or Five Below up close and meet the people behind the business.\n\nFive Below is the Philly-headquartered retailer with 2,000+ stores. The trek is a look at how a fast-growing public company picks products and decides where to grow.\n\nThese forms are interest only, so filling one out doesn’t guarantee a spot. Forms due October 23, and spots will be confirmed by October 30.",
    "links": [
      [
        "Five Below interest form",
        "https://forms.gle/TNNZDG82aBYcSaUV7"
      ]
    ]
  },
  {
    "id": "2026-11-06-philly-trek-touchpoint",
    "title": "Philly Trek: TouchPoint",
    "committee": "ap",
    "stage": 5,
    "when": "Fri, Nov 6, 9 am–12 pm",
    "date": "2026-11-06",
    "note": "For first- and second-years. <a href=\"https://docs.google.com/forms/d/e/1FAIpQLSdhLwgaHzydifQoAvcnmm0qtxrLSR6z-VbhxVQi_o-Z7unwHw/viewform\" target=\"_blank\">Interest form</a> due Oct 23; spots confirmed by Oct 30.",
    "who": "First- and second-years",
    "where": "TouchPoint, Philadelphia",
    "what": "A trek to a privately held company (founded 1899) that buys and holds niche engineered-products businesses",
    "why": "Explore a permanent-capital alternative to private equity up close",
    "blurb": "Curious what it’s really like inside a 100+ year old holding company or a fast-growing Philly retailer? Pick your trek (or sign up for both!) for a chance to explore TouchPoint or Five Below up close and meet the people behind the business.\n\nTouchPoint is a privately held company (founded 1899) that buys and holds niche engineered-products businesses for the long run. Basically a permanent-capital alternative to private equity.\n\nThese forms are interest only, so filling one out doesn’t guarantee a spot. Forms due October 23, and spots will be confirmed by October 30.",
    "links": [
      [
        "TouchPoint interest form",
        "https://docs.google.com/forms/d/e/1FAIpQLSdhLwgaHzydifQoAvcnmm0qtxrLSR6z-VbhxVQi_o-Z7unwHw/viewform"
      ]
    ]
  },
  {
    "id": "2026-11-06-philly-connections",
    "title": "Philly Connections",
    "committee": "social",
    "stage": 5,
    "when": "Fri, Nov 6, 1–4:30 pm",
    "date": "2026-11-06",
    "note": "JMHH 270. With Wharton Together. Starts with lunch at 1 pm with Renita Miller.",
    "who": "STEP cohorts, with E/CDs leading groups",
    "where": "Starts in JMHH 270, then around Philly: a nonprofit organization and a Philly landmark",
    "what": "A day in Philly with your cohort, starting with lunch with Renita Miller",
    "why": "Explore a Philly nonprofit and landmark and grow closer to your cohort",
    "blurb": "Join STEP for a day in Philly by exploring a nonprofit organization, visiting an interesting Philly landmark, and growing closer to your fellow cohort members throughout the process. It will start with lunch at 1:00 pm and end around 4:30 pm. Run with Wharton Together.",
    "links": [
      [
        "Leader availability form (E/CDs)",
        "https://docs.google.com/forms/d/e/1FAIpQLSdR7InfIOr-tjiF1Wzg1cqUQGyzedgeFgvZA2ZKGqG3v7VZJw/viewform",
        "internal"
      ]
    ]
  },
  {
    "id": "2026-10-16-citi-banking-breakfast",
    "title": "Citi Banking Breakfast",
    "committee": "ap",
    "stage": 5,
    "when": "Fri, Oct 16, 9:30–10:30 am",
    "date": "2026-10-16",
    "note": "JMHH 260. For second-years. Catered breakfast with first- and second-year analysts and the Citi recruiting team.",
    "who": "Second-years",
    "where": "JMHH 260",
    "what": "A catered breakfast with Citi analysts and recruiters",
    "why": "Meet first- and second-year analysts and the Citi recruiting team",
    "blurb": "Join first- and second-year analysts and the Citi recruiting team over a catered breakfast."
  },
  {
    "id": "2026-11-18-first-year-summer-panel",
    "title": "First-Year Summer Panel",
    "committee": "ap",
    "stage": 5,
    "when": "Wed, Nov 18, 5:15–6:15 pm",
    "date": "2026-11-18",
    "note": "JMHH F85. For first- and second-years. With Wharton Council and JWS.",
    "who": "First- and second-years",
    "where": "JMHH F85",
    "what": "A panel on ways to spend your summer, from research programs like GRIP and SIRE to internships in fields like tech and finance, with a live Q&A",
    "why": "Hear firsthand from students who have done these programs and get practical tips on applications and deadlines",
    "blurb": "The First-Years Summer Opportunities Panel is an event hosted in collaboration with Wharton Council to allow first and second year students to explore ways to spend their summer, including research programs like GRIP and SIRE and traditional internships across fields like tech and finance.\n\nJoin us on November 18th from 5:15 PM to 6:15 PM to hear firsthand from students who have done these programs, get practical tips on applications and deadlines, and ask your questions in a live Q&A. Whether you have a clear plan or no idea where to start, this panel is a great first step toward a meaningful summer.",
    "image": [
      "images/20261118_ap_first-year-summer-panel.webp",
      "Flyer: Wharton Council, STEP, and JWS present Wharton Summer Opportunities 101. Explore what your freshman and sophomore summers can be. Hear upperclassmen share real experiences across GRIP, SIRE, WRAP, finance, tech, consulting, healthcare, government, and more. Wed, Nov 18, 5:15–6:15 pm, JMHH F85."
    ]
  },
  {
    "id": "2026-11-17-explore-and-apply-crafting-your-wharton-journey",
    "title": "Explore & Apply: Crafting Your Wharton Journey",
    "committee": "ce",
    "stage": 5,
    "when": "Tue, Nov 17, 6:30–7:30 pm",
    "date": "2026-11-17",
    "note": "JMHH G50. Everyone welcome. A first-year-led panel on choosing events, programs, and classes. Bao buns provided. <a href=\"https://groups.wharton.upenn.edu/w/_/_/events/d2hhcnRvbjpFdmVudDoxMjY0MDE=\" target=\"_blank\">RSVP</a>.",
    "who": "Everyone is welcome",
    "where": "JMHH G50",
    "what": "A first-year-led panel with WH 1010/2010 TAs, a peer advisor, an SLB member, and a first-year moderator",
    "why": "Choose the events, programs, and classes that fit your personal values, and build community around a shared experience",
    "blurb": "“There are so many great events, but I don’t know which ones to go to” is a feeling every first-year student knows. This panel brings together WH 1010/2010 TAs, a peer advisor, a Student Leadership Board (SLB) member, and a first-year moderator: all students who are uniquely suited to help first-years choose the events, programs, and classes that fit their personal values.\n\nThrough this first-year-led discussion, students will find their own direction and build community around a shared, and sometimes vulnerable, experience. Everyone is welcome, and bao buns will be provided!",
    "links": [
      [
        "RSVP",
        "https://groups.wharton.upenn.edu/w/_/_/events/d2hhcnRvbjpFdmVudDoxMjY0MDE="
      ]
    ],
    "image": [
      "images/20261117_ce_explore-and-apply.png",
      "Flyer: Explore & Apply: Crafting Your Wharton Journey. Tues, Nov. 17, 6:30 pm, JMHH G50. A panel discussion around the shared, sometimes vulnerable, experience of choosing events, programs, and classes that fit your personal values. Food provided."
    ]
  },
  {
    "id": "undated-research-symposium",
    "title": "Research Symposium",
    "committee": "ap",
    "stage": 1,
    "when": "Spring",
    "note": "Utsav asked A&P to run it. Moved to next semester."
  },
  {
    "id": "undated-philly-trek-five-below-rescheduled",
    "title": "Philly Trek: Five Below (rescheduled)",
    "committee": "ap",
    "stage": 2,
    "when": "Spring, TBD",
    "note": "Rescheduled from Nov 5. For first- and second-years.",
    "who": "First- and second-years",
    "where": "Five Below, Philadelphia",
    "what": "A trek to the Philly-headquartered retailer with 2,000+ stores",
    "why": "See how a fast-growing public company picks products and decides where to grow"
  },
  {
    "id": "2026-11-16-professional-dining-101",
    "title": "Professional Dining 101",
    "committee": "ap",
    "stage": 5,
    "when": "Mon, Nov 16, 6–8 pm",
    "date": "2026-11-16",
    "note": "JMHH 8th floor. Primarily for first-years; space is limited. Hands-on dining etiquette practice with a mocktail reception and fall-themed meal. <a href=\"https://groups.wharton.upenn.edu/w/_/_/events/d2hhcnRvbjpFdmVudDoxMjYyNTA=\" target=\"_blank\">Register</a> by Wed, Nov 11.",
    "who": "Primarily first-years (space is limited)",
    "where": "Huntsman Hall (JMHH), 8th floor",
    "what": "Hands-on practice in professional dining etiquette, led by Dr. Janis Moore Campbell of Temple’s Fox School of Business",
    "why": "So you’re prepared for meals with clients, your boss, or anyone in a professional setting",
    "blurb": "Feeling uncertain about navigating professional events? Join us for an evening of hands-on practice in professional dining etiquette, facilitated by Dr. Janis Moore Campbell of Temple’s Fox School of Business.\n\nThe evening will begin with a mocktail reception and continue with a fall-themed meal. Students will learn and practice making introductions, engaging in networking conversations, navigating a reception, observing dining etiquette, and participating in professional dinner conversations.\n\nRegister by November 11. Space is limited.",
    "links": [
      [
        "Register (by Nov 11)",
        "https://groups.wharton.upenn.edu/w/_/_/events/d2hhcnRvbjpFdmVudDoxMjYyNTA="
      ]
    ],
    "image": [
      "images/20261116_ap_professional-dining-101.webp",
      "Flyer: Professional Dining 101, Monday, Nov. 16, 6–8 pm, JMHH 8th Floor. Join STEP for a night of professional etiquette, gratitude, and connection!"
    ]
  },
  {
    "id": "2026-12-04-day-of-service",
    "title": "Day of Service",
    "committee": "ce",
    "stage": 5,
    "when": "Fri, Dec 4, 1–4 pm",
    "date": "2026-12-04",
    "note": "Meet in JMHH F90. Pick one of three sites: The Wardrobe or Sharing Excess (off campus), or an on-campus session at Wharton. Attending an off-campus site gets you into Winter Whartonland. Spots are limited. <a href=\"https://groups.wharton.upenn.edu/w/d2hhcnRvbjpIdWI6MjM3MDc=/_/events/d2hhcnRvbjpFdmVudDoxMjY0NjY=\" target=\"_blank\">Register</a>.",
    "links": [
      [
        "Register",
        "https://groups.wharton.upenn.edu/w/d2hhcnRvbjpIdWI6MjM3MDc=/_/events/d2hhcnRvbjpFdmVudDoxMjY0NjY="
      ]
    ],
    "who": "Everyone",
    "where": "Meet in JMHH F90, then head to one of three sites: The Wardrobe and Sharing Excess (off campus), or on campus at Wharton",
    "what": "Sort clothing for neighbors in need at The Wardrobe, fight food waste at Sharing Excess, or explore how community engagement creates lasting impact at Wharton",
    "why": "A study break that gives back, and the last way to qualify for Winter Whartonland",
    "blurb": "Want a study break that means something? Join STEP Community Engagement for a Day of Service on Friday, December 4, 1–4 PM! Pick from three options running simultaneously:\n\n• Sort clothing for neighbors in need at The Wardrobe\n\n• Fight food waste at Sharing Excess\n\n• Explore how community engagement creates lasting impact at Wharton\n\nAdditionally, if you sign up for and attend an off-campus location (The Wardrobe or Sharing Excess), you will automatically gain admission to Winter Whartonland! Spots are limited.\n\nEveryone meets in JMHH F90 first.",
    "image": [
      "images/20261204_ce_day-of-service.png",
      "Flyer: Join STEP Community Engagement for Day of Service, Friday, Dec. 4, 1–4 PM. Sign up for one: The Wardrobe, Sharing Excess, or Wharton. Register at whr.tn/service26."
    ]
  },
  {
    "id": "2026-11-14-hoco-alumni-brunch",
    "title": "Hoco Alumni Brunch",
    "committee": "mentorship",
    "stage": 5,
    "public": false,
    "when": "Sat, Nov 14, 10 am–12 pm",
    "date": "2026-11-14",
    "note": "Renata’s Kitchen. Not for first-years. <a href=\"https://forms.gle/BY2p5kjN7HZZ7q7D9\" target=\"_blank\">RSVP</a> by Sat, Nov 7; first come, first served. You’ll get a confirmation email or be placed on the waitlist before the event.",
    "who": "Current E/CDs, committee members, former STEP students and cohort leaders (Classes of 2027, 2028, and 2029), and alumni (not for first-years)",
    "where": "Renata’s Kitchen, 3940 Baltimore Ave, Philadelphia, PA 19104",
    "what": "STEP’s 2nd annual Alumni Homecoming Brunch",
    "why": "Reconnect with familiar faces, meet alumni, and celebrate the STEP community",
    "blurb": "Join the Mentorship Committee for STEP’s 2nd annual Alumni Homecoming Brunch to reconnect with familiar faces, meet alumni, and celebrate the STEP community. Open to current E/CDs, committee members, former STEP students and cohort leaders in the Classes of 2027, 2028, and 2029, and alumni. It is not for first-years. RSVP by Saturday, November 7. Spots are first come, first served, and you’ll get a confirmation email or be placed on the waitlist before the event.",
    "links": [
      [
        "RSVP form",
        "https://forms.gle/BY2p5kjN7HZZ7q7D9"
      ]
    ]
  },
  {
    "id": "2026-12-05-winter-whartonland",
    "title": "Winter Whartonland",
    "committee": "social",
    "stage": 5,
    "when": "Sat, Dec 5, 8–10:30 pm",
    "date": "2026-12-05",
    "note": "Ice skating and food at Penn’s Landing. To participate: 2 STEP class-wide events, or 1 class-wide and 1 cohort/pod event. Last chance: attend an off-campus Day of Service site (Fri, Dec 4).",
    "who": "STEP members who attend two class-wide events, or one class-wide and one cohort/pod event",
    "where": "Penn’s Landing Ice Rink",
    "what": "Ice skating, with food provided by STEP",
    "why": "Bond and destress before finals",
    "blurb": "Join STEP for Winter Whartonland on December 5 from 8–10:30 PM at the Penn’s Landing Ice Rink! Bond and destress before finals with ice skating and food provided by STEP.\n\nIn order to participate in Winter Whartonland, you must participate in either two STEP class-wide events or one STEP class-wide event and one cohort/pod event.\n\nThe only remaining class-wide event is Day of Service on December 4. You must sign up for and attend volunteering at an off-campus location (The Wardrobe or Sharing Excess) for it to count.",
    "image": [
      "images/20261205_social_winter-whartonland.png",
      "Flyer: Winter Whartonland, Saturday, December 5, 8 pm, Penn’s Landing Ice Rink. Ice skating and food provided by STEP! A penguin in a blue hat ice skates inside a snow globe."
    ]
  },
  {
    "id": "2027-01-19-next-gen-interview-confidence-lab",
    "title": "Next Gen: Interview Confidence Lab",
    "committee": "ap",
    "stage": 3,
    "when": "Tue, Jan 19, 9 am–5:30 pm",
    "date": "2027-01-19",
    "note": "Location TBD. Open to anyone, geared toward second-years. Run by Wharton Undergraduate Division. All-day interview workshop the day before classes start, with light breakfast and lunch, business formal dress code, and in-person mock interviews. Free; limited spots. Register by Jan 18.",
    "who": "Anyone recruiting this spring, whether it’s your first interview or your 15th. Geared toward second-years.",
    "where": "TBD",
    "what": "An all-day interactive workshop on recruiting interviews: Tell Me About Yourself, Why This Organization?, using stories to talk about your skills, and one-way video interviews, plus in-person mock interviews with special guests and feedback from a recruiter",
    "why": "Practice before spring recruiting interviews get real, with food and support along the way",
    "blurb": "Before recruiting gets real, get some real practice. Next Gen is an interactive workshop that prepares you for spring recruitment interviewing, and this year’s theme is the Interview Confidence Lab. It’s geared toward second-years, but whether you are recruiting for the first time or the 15th time, anyone is welcome to come learn with us. We’ll meet all day on January 19 (yes, the day before classes start), 9 AM–5:30 PM, with light breakfast and lunch provided, plus learning and support. Dress code is business formal. It’s free, but spots are limited. Come with all your questions! There will also be in-person mock interviews with some special guests.\n\nWhat we’ll cover:\n\n• Tell Me About Yourself: organize your answer and explain your background in a way that’s relevant to the position\n\n• Why This Organization?: research an organization, explain your interest, and close an interview\n\n• Using Stories to Talk About Your Skills: use real experiences to answer interview questions\n\n• One-Way Video Interviews: how they’re used in hiring and what recruiters look for in recorded responses\n\nThis is a hands-on session, so come prepared to participate: you’ll work on your answers, practice with others, and get feedback throughout.\n\nRegister by January 18 at whr.tn/nextgen27.",
    "links": [
      [
        "Register (by Jan 18)",
        "https://groups.wharton.upenn.edu/w/_/_/events/d2hhcnRvbjpFdmVudDoxMjY1NzI="
      ]
    ],
    "image": [
      "images/20270119_ap_next-gen-interview-confidence-lab.png",
      "Flyer: Next Gen Interview Confidence Lab, Jan 19, 2027, 9 AM–5 PM, location TBD. Before recruiting gets real, get some real practice. Register by Jan. 18, 2027 at whr.tn/nextgen27. Wharton and STEP logos."
    ]
  },
  {
    "id": "2027-01-22-welcome-back-kickoff-meeting",
    "title": "Welcome Back Kickoff Meeting",
    "committee": "internal",
    "stage": 3,
    "public": false,
    "when": "Fri, Jan 22, 11:30 am–1 pm",
    "date": "2027-01-22",
    "note": "Required for everyone in STEP (except those abroad). Room TBD, to be announced. No registration; just show up and fill out the attendance form there.",
    "who": "Everyone in STEP, directors included (except those abroad). Required.",
    "where": "TBD, to be announced",
    "what": "The spring kickoff meeting, focused on SP27 goals, expectations, recruitment, and more",
    "why": "Start the semester together and get everyone on the same page",
    "blurb": "Welcome back! Join all of STEP, including the directors, for our spring kickoff meeting on Friday, January 22, from 11:30 AM to 1 PM. We’ll cover SP27 goals, expectations, recruitment, and more. Attendance is required for everyone in STEP (except those abroad), and there is no registration. Just show up and fill out the attendance form there. The room is still to be determined and will be announced soon."
  },
  {
    "id": "undated-senior-tech-tutoring",
    "title": "Senior Tech Tutoring",
    "committee": "ce",
    "stage": 1,
    "when": "Spring (maybe)"
  },
  {
    "id": "2027-02-13-testing123",
    "title": "testing123",
    "committee": "internal",
    "stage": 5,
    "date": "2027-02-13",
    "note": "fun event",
    "who": "everyone",
    "where": "tbd",
    "what": "fun event",
    "why": "fun event",
    "blurb": "fun event",
    "links": [
      [
        "fun event",
        "https://www.linkedin.com/in/nicolasdorazio"
      ]
    ],
    "image": [
      "images/20270213_internal_testing123.webp",
      "Red test flyer with white text"
    ]
  }
];
