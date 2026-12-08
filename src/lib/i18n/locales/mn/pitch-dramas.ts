import { APP_NAME } from "@/config/site";

// Pitch deck (/pitch): two real social-media storms and the officials' sourced positions.
// Researched 7 Dec 2026 from press reports. Private individuals are not named.
export const pitchDramasCopy = {
  dramas: {
    heading: "Two storms that show the stakes",
    lead: "In Mongolia, a post can bring down a government. Twice in 18 months, social media set the national agenda.",
    angleLabel: "On the battlefield:",
    fixLabel: `With ${APP_NAME}:`,
    items: [
      { when: "May to June 2025 · Instagram", title: "Designer handbags bring down a Prime Minister",
        summary: "Viral Instagram posts showed the Prime Minister's son and his fiancée with luxury gifts. Youth-led protests began on 14 May 2025 and a petition passed 58,000 signatures. PM L. Oyun-Erdene's office called the claims unfounded and blamed a hostile campaign. He lost a confidence vote on 3 June and resigned.",
        angle: "Real outrage and an organised campaign look the same on an open network. Each side accused the other, and nobody could check who was posting.",
        fix: "Every account belongs to a verified person. Real citizens are visible, and a swarm of fakes cannot pose as a movement." },
      { when: "November 2026 · Social-media livestream", title: "A livestreamed allegation, and a President resigns",
        summary: "On 14 Nov 2026 a former Ulaanbaatar mayor living abroad alleged in a social-media livestream that President U. Khürelsükh took bribes over a 2019 coal-railway contract. The claims are unproven. The President denied them, resigned on 17 Nov to clear his name and asked a court to establish the facts.",
        angle: "An unverified claim reached the whole country in hours. The evidence lagged days behind it.",
        fix: "Claims carry their author's verified identity, corrections stay attached, and context notes appear only when raters from both camps agree." },
    ],
    note: "Summaries of press reports (Telegraph, CNN, AP, Euronews, Mongolia Weekly). The 2026 allegations are unproven and denied.",
  },
  leaders: {
    heading: "Who governs the battlefield",
    lead: "Shown for context, on neither side. Their decisions shape how Mongolia governs social media.",
    note: "Positions from public reports as of 7 Dec 2026. No endorsement of this project by any official is implied.",
    people: [
      { name: "Ukhnaagiin Khürelsükh", office: "President, June 2021 to 19 Nov 2026", photo: "/pitch/khurelsukh.jpg",
        credit: "Office of the President of Mongolia, CC BY-SA 4.0",
        positions: [
          "Vetoed the 2023 Law on Protecting Human Rights on Social Media: it lacked public participation and conflicted with the Constitution. Parliament accepted the veto in March 2023.",
          "Resigned in Nov 2026 after unproven allegations spread in a social-media livestream. He denies them.",
        ] },
      { name: "Sandagiin Byambatsogt", office: "Speaker of the State Great Khural; acting President since 19 Nov 2026", photo: "/pitch/byambatsogt.jpg",
        credit: "State Great Khural of Mongolia, CC BY 4.0",
        positions: [
          "Acting President until a snap election, due by about March 2027. Has said he will not run.",
          "No public position on disinformation found as of 7 Dec 2026.",
        ] },
      { name: "Nyam-Osoryn Uchral", office: "Prime Minister since March 2026", photo: "/pitch/uchral.jpg",
        credit: "Government of Mongolia, CC BY 4.0 (cropped)",
        positions: [
          "As Minister of Digital Development in Jan 2023, introduced the social media law, framed as protecting children and vulnerable groups from online harassment.",
          "Said the biggest social network restricted only 32 items at the government's request in Jan to Jun 2022.",
        ] },
    ],
  },
  sources: [
    { label: "Telegraph: Designer handbags bring down Mongolia's PM, 3 Jun 2025", url: "https://www.yahoo.com/news/designer-handbags-diamond-rings-bring-100904892.html" },
    { label: "CNN: How protests over designer handbags threw Mongolia into crisis", url: "https://keyt.com/news/national-world/cnn-world/2025/06/01/how-protests-over-designer-handbags-threw-mongolia-into-political-crisis/" },
    { label: "AP: Mongolia's president says he will step down, 17 Nov 2026", url: "https://ny1.com/nyc/all-boroughs/ap-top-news/2026/11/17/mongolias-president-says-he-will-step-down-after-facing-accusations-of-corruption" },
    { label: "Euronews: Mongolia faces snap presidential vote, 22 Nov 2026", url: "https://euronews.com/2026/11/22/mongolia-faces-snap-presidential-vote-as-outgoing-leader-calls-for-constitutional-reform" },
    { label: "Mongolia Weekly: Why President Khürelsükh resigned", url: "https://www.mongoliaweekly.org/post/why-president-khurelsukh-resigned-and-what-happens-next" },
    { label: "Kazinform: Khürelsükh asks court to establish the truth, 2 Dec 2026", url: "https://jen.jiji.com/partners/kazinform/20261202KAZ-cd112813-54ef-454e-8/" },
    { label: "AKIpress: Social media law introduced by the digital minister, Jan 2023", url: "https://akipress.com/news:692534:Mongolia_s_government_accused_of_approving_law_that_threatens_freedom_of_speech/" },
    { label: "AKIpress: 350,000 fake accounts estimate, Dec 2023", url: "https://m.akipress.com/news:748024:Cyber_crimes_account_for_26__of_all_crimes_registered_in_Mongolia/" },
    { label: "IRI: Mongolia public opinion poll, Mar to Apr 2022", url: "https://www.iri.org/wp-content/uploads/2022/08/Eng-Public-Opinion-Poll-Final-PUBLIC.pdf" },
    { label: "Wikimedia Commons: portraits of Khürelsükh, Byambatsogt and Uchral", url: "https://commons.wikimedia.org/wiki/File:Prime_Minister_Nyam-Osoryn_Uchral,_Official_Portrait_2026_(cropped).png" },
  ],
} as const;
