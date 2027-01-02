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
      "Anyone, without an account. Say what happened, how urgent it is and where. The report is on the map straight away, marked “Unconfirmed” until our team has checked it.",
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
  "/about": {
    heading: "About Crisis Nexus",
    text: "Crisis Nexus helps people in India share local incident reports, find hospitals and see what relief teams need.",
    title: "About Crisis Nexus · Community reporting in India",
    description: "Learn how Crisis Nexus handles community reports, what an unconfirmed report means and how to search for hospitals without sharing your location.",
    sections: [
      {
        heading: "Who sees a report?",
        text: "Anyone can submit a report without signing in. People browsing the incident map can see the location and description. Leave out private details such as names and phone numbers.",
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
    data: "/api/incidents",
    heading: "Hear what’s happening around you",
    text: "Incident reports from people nearby, official weather warnings and the closest hospitals, in one place.",
    title: "Crisis Nexus: incidents and weather warnings near you",
    description:
      "Incident reports from people nearby, official weather warnings, the closest hospitals and the emergency numbers for India. Free, and it can read the news to you.",
  },
  "/incidents": {
    chunk: "Incidents",
    data: "/api/incidents",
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
      "Find the closest hospital to you or in any city: address, phone number, distance, directions and drive time. Call before you travel if you can.",
  },
  "/resources": {
    chunk: "Resources",
    data: "/api/resources",
    heading: "Supplies",
    text: "What relief teams can hand out today, and what is running out. Pick an item to give it.",
    title: "Relief supplies in stock and needed · Crisis Nexus",
    description:
      "See how much water, food, medicine, blankets and other relief supplies are in stock and which are running out, and give what is needed or pledge money.",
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
