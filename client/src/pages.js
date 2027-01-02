export const SITE = "https://crisis-nexus.vercel.app";

export const HELPLINES = [
  { number: "112", name: "Emergency" },
  { number: "108", name: "Ambulance" },
  { number: "101", name: "Fire" },
  { number: "1078", name: "Disaster helpline", tel: "0111078" },
];

export const QUESTIONS = [
  {
    question: "Which number do I call in an emergency in India?",
    answer:
      "Call 112. It reaches the police, the fire service and ambulances. In most states 108 also calls an ambulance. 101 is the fire service, and 1078 is the national disaster helpline.",
  },
  {
    question: "Does a report here reach the emergency services?",
    answer: "No. It tells people nearby, and our team checks it. If someone is in danger, call 112 first.",
  },
  {
    question: "Who can report an incident?",
    answer:
      "Anyone, without an account. Say what happened, how urgent it is and where. The report is on the map straight away, marked “Unconfirmed” until review or expiry.",
  },
  {
    question: "Where does the information come from?",
    answer:
      "Incidents come from people on the spot. Weather and official warnings come from OpenWeather, and hospitals with their phone numbers from Google Maps.",
  },
  {
    question: "What does it cost?",
    answer:
      "Nothing. Reading, reporting and finding a hospital work without an account. You only need one to keep a seat at an event, give supplies or pledge money.",
  },
];

// The public pages. The build writes an HTML file for each, and everything else stays out of search results.
// `chunk` and `data` are the code and the answer that page needs first, so the browser can fetch them straight away.
export const PAGES = {
  "/privacy": {
    heading: "Privacy policy",
    title: "Privacy policy · Crisis Nexus",
    description:
      "How Crisis Nexus handles location, incident reports, account details and requests to review public information.",
    text: "This page explains what we collect, who can see it and how to limit sharing.",
    sections: [
      {
        heading: "Incident reports",
        text: "The review team receives your precise pin, address, description, time and estimated impact. The public sees rounded coordinates, category, urgency, time and status. After review, the team can publish a general area, summary and impact count. Use the flag button on a report to request review or removal.",
        to: "/incidents",
        label: "Review a report",
      },
      {
        heading: "Location and external services",
        text: "With location permission, we use your position to sort reports and show local weather. BigDataCloud receives rounded coordinates for place names. OpenWeather receives a coarse location. OpenStreetMap serves map tiles. Hospital searches send your query and, when available, your location to Google Maps. Browser speech features may use a network voice. You can disable location access in your browser and search by city.",
        to: "https://policies.google.com/privacy",
        label: "Google Privacy Policy",
      },
      {
        heading: "Accounts and storage",
        text: "We store usernames, email addresses, password hashes, event registrations, offers, pledges and points. Authorized team members can review relevant records. Brevo delivers sign-in related email codes. Your browser stores session tokens. Hosting and abuse prevention can process network addresses. Expiry removes reports from public listings. Internal records can remain for moderation and follow-up until removed by the operator.",
        to: "/terms",
        label: "Terms of use",
      },
    ],
  },
  "/terms": {
    heading: "Terms of use",
    title: "Terms of use · Crisis Nexus",
    description:
      "Rules for community incident reporting, hospital listings, supply offers and voluntary pledges on Crisis Nexus.",
    text: "Crisis Nexus is a community information service. In an emergency in India, call 112. Submitting a report does not dispatch help.",
    sections: [
      {
        heading: "Check before relying on a report",
        text: "Coverage is incomplete. Information can be outdated or inaccurate. Follow directions from local authorities. Submit only observations you believe to be true. Leave personal details out of reports. We may hide or remove reports and restrict misuse.",
        to: "/about",
        label: "About the project",
      },
      {
        heading: "Hospital listings",
        text: "Listings and routes come from Google Maps. Check services and opening hours directly. By using Google Maps features you agree to the applicable Google Maps terms and acknowledge the Google Privacy Policy.",
        to: "https://maps.google.com/help/terms_maps/",
        label: "Google Maps terms",
      },
      {
        heading: "Google services",
        text: "The Google Terms of Service and Google Privacy Policy also apply to the Google features used here. The privacy page links to the policy.",
        to: "https://policies.google.com/terms",
        label: "Google Terms of Service",
      },
      {
        heading: "Offers and pledges",
        text: "An offer is an intention to give. Coordinate delivery with the team before travelling. Availability changes and the board only reflects the latest checks. We do not process payments or collect bank details here.",
        to: "/privacy",
        label: "Privacy policy",
      },
    ],
  },
  "/about": {
    heading: "About Crisis Nexus",
    text: "Crisis Nexus helps people in India share local incident reports, find hospitals and see what relief teams need.",
    title: "About Crisis Nexus · Community reporting in India",
    description:
      "Learn how Crisis Nexus handles community reports, what an unconfirmed report means and how to search for hospitals without sharing your location.",
    sections: [
      {
        heading: "Who sees a report?",
        text: "Anyone can report without signing in. The public sees an approximate pin. Reviewers can publish a general area and summary. Leave out private details such as names and phone numbers.",
        to: "/report",
        label: "Report an incident",
      },
      {
        heading: "What does “Unconfirmed” mean?",
        text: "The Crisis Nexus team has yet to check the report. Look at the time and status before sharing it. A report on this site does not dispatch emergency services.",
        to: "/incidents",
        label: "Check incident reports",
      },
      {
        heading: "Can I search without sharing my location?",
        text: "Yes. Enter a city on the hospitals page to search Google Maps listings around the city centre. If you share your location, you can also see distances from where you are.",
        to: "/hospitals",
        label: "Find a hospital",
      },
    ],
  },
  "/": {
    heading: "Hear what’s happening around you",
    text: "Community reports, weather warnings and nearby hospitals, in one place.",
    title: "Crisis Nexus: incidents and weather warnings near you",
    description:
      "Incident reports from people nearby, official weather warnings, nearby hospitals and the emergency numbers for India. Free, and it can read the news to you.",
  },
  "/incidents": {
    chunk: "Incidents",
    heading: "Incidents",
    text: "People on the spot report these. “Unconfirmed” means our team hasn’t checked the report yet.",
    title: "Floods, fires and accidents near you · Crisis Nexus",
    description:
      "Floods, fires, cyclones, earthquakes and accidents reported by people in India, on a map and in a list with the distance from you, the urgency and the status.",
  },
  "/hospitals": {
    chunk: "Hospitals",
    heading: "Hospitals near you",
    text: "Use your location or search for a city to see which ones are close.",
    title: "Hospitals near you, with phone numbers · Crisis Nexus",
    description:
      "Find nearby hospital listings by city or location, with addresses, available phone numbers and directions. Call before you travel if you can.",
  },
  "/resources": {
    chunk: "Resources",
    data: "/api/resources",
    heading: "Supplies",
    text: "Counts are verified by the team for 24 hours at the centre shown. Unverified means there is no current count.",
    title: "Relief supplies in stock and needed · Crisis Nexus",
    description:
      "Check recent counts from relief centres, offer supplies for review or record a pledge without making a payment.",
  },
  "/events": {
    chunk: "Events",
    heading: "Events",
    text: "Trainings and drills that teach you what to do before help arrives.",
    title: "Disaster trainings and drills · Crisis Nexus",
    description:
      "Upcoming first aid trainings, evacuation drills and workshops, with the date, the place and the number of seats left. Keep a seat online.",
  },
  "/report": {
    chunk: "Report",
    heading: "Report an incident",
    text: "This tells people nearby. It doesn’t reach the police, fire service or ambulance: if someone is in danger, call 112 first.",
    title: "Report a flood, fire or accident · Crisis Nexus",
    description:
      "Tell people nearby about a flood, fire, accident or other danger. Mark the place on the map and say how urgent it is. No account needed. In danger? Call 112 first.",
  },
};
