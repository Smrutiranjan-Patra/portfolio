import { portfolio } from "../data/portfolio";

/**
 * Local mode: a small keyword router over the site's own content. It never
 * invents anything; every answer is assembled from src/data/portfolio.js.
 * Replace it by setting REACT_APP_CHATBOT_API_URL to a real backend.
 *
 * Voice: Rusty answers in Smrutiranjan's own words, first person and active
 * ("I build…", "You can reach me…"), never "he" or "his".
 */

const { hero, journey, projects, skills, contact, achievements, resumeUrl, name } = portfolio;

const current = journey.find((entry) => entry.current);
const pastRoles = journey.filter((entry) => entry.kind === "role" && !entry.current).reverse();
const origin = journey.find((entry) => entry.kind === "origin");
const training = journey.find((entry) => entry.kind === "training");

const skillGroups = skills.reduce((acc, skill) => {
  (acc[skill.group] ||= []).push(skill.name);
  return acc;
}, {});

const email = contact.links.find((link) => link.href.startsWith("mailto:"));
const phone = contact.links.find((link) => link.href.startsWith("tel:"));
const profiles = hero.socialLinks.filter((link) => link.href.startsWith("http"));

// Lowercase the first letter, unless it starts an acronym ("AI-powered").
const lowerFirst = (text) =>
  /^[A-Z]{2}/.test(text) ? text : text.charAt(0).toLowerCase() + text.slice(1);

const article = (word) => (/^[aeiou]/i.test(word) ? "an" : "a");

/** ["a", "b", "c"] → "a, b and c" */
const listJoin = (items) =>
  items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

/**
 * Turn a resume-style bullet into a first-person sentence:
 *   "Built a unified module…" → "I built a unified module…"
 *   "Building India's first…" → "I'm building India's first…"
 */
const firstPerson = (line) => {
  const lower = lowerFirst(line);
  return /^\w+ing\b/.test(lower) ? `I'm ${lower}` : `I ${lower}`;
};

const bullets = (lines) => lines.map((line) => `• ${line}`).join("\n");

const REPLIES = {
  greet: () =>
    `Hi! I'm Rusty, ${name}'s AI assistant. I answer in his own words, so ask me about my AI skills, tech stack, current role, projects, or how to reach me.`,

  ai: () =>
    `I'm an AI-powered full-stack developer. I build with LLM APIs, prompt engineering, and retrieval-augmented generation (RAG), and I use AI assistants every day to ship faster. I'm also studying for an MCA in AI and Machine Learning at Amity University, alongside my day job.\n\n${bullets([
      `AI & LLMs: ${(skillGroups["AI & LLMs"] || []).join(", ")}`,
      `AI tools: ${(skillGroups["AI tools"] || []).join(", ")}`,
    ])}\n\nIn fact, Rusty, the assistant you're chatting with right now, is one of my AI projects.`,

  skills: () =>
    `My core stack: I build APIs with Python and Flask, run async work on Celery and Redis, build interfaces with React and Next.js, and model data in PostgreSQL. I ship it all with Docker, Jenkins, and AWS, and I add LLM features with prompt engineering and RAG.\n\nHere's everything I work with:\n${bullets(
      Object.entries(skillGroups).map(([group, names]) => `${group}: ${names.join(", ")}`)
    )}`,

  experience: () => {
    const [company, product] = current.place.split(" — ");
    const earlier = pastRoles.map(
      (role) => `${article(role.title)} ${role.title} at ${role.place.split(" — ")[0]} (${role.period})`
    );
    return `Right now I work as ${article(current.title)} ${current.title} at ${company}${
      product ? `, building ${product}` : ""
    }, since ${current.period.split(" - ")[0]}. ${current.narrative}\n\nA few things I've shipped in this role:\n${bullets(
      current.points.slice(0, 3).map(firstPerson)
    )}\n\nBefore that, I was ${listJoin(earlier)}.`;
  },

  projects: () =>
    `I build side projects whenever a problem grabs me:\n${bullets(
      projects.map(
        (project) =>
          `${project.name} (${project.role}): ${firstPerson(project.outcome)}${project.live ? ` Try it at ${project.live}` : ""}`
      )
    )}`,

  education: () =>
    `I started out in commerce: I earned a ${origin.title.replace(", ", " in ")} from ${origin.place.split(",")[0]} (${origin.period}). Then I switched to software and completed ${training.place.split(",")[0]}'s full-time ${training.title} (${training.period}). Today I'm studying for an MCA in AI and Machine Learning at Amity University (Online), alongside my job, and I expect to finish in 2027.`,

  availability: () =>
    `Yes, I'm open to new roles! I do my best work in ${lowerFirst(contact.note)}\n\nIf you have something in mind, email me at ${email?.label} or send a message through the contact form at the bottom of this page.`,

  contact: () =>
    `You can reach me directly:\n${bullets([
      ...(email ? [`Email: ${email.label}`] : []),
      ...(phone ? [`Phone: ${phone.label}`] : []),
      ...profiles.map((link) => `${link.label}: ${link.href}`),
    ])}\n\nOr send me a message through the contact form at the bottom of this page, and I'll get back to you.`,

  location: () => `I'm based in ${hero.location}.`,

  resume: () =>
    `You can read my resume right here: open "resume.pdf" in the top bar, or download it from ${window.location.origin}${resumeUrl}`,

  achievements: () =>
    `A few things I'm proud of:\n${bullets(achievements.map(firstPerson))}`,

  fallback: () =>
    "I can only answer from what's on this site right now. Try asking me about my AI skills, tech stack, current role, projects, education, or how to reach me.",
};

// Each intent lists words (matched as word prefixes) and phrases. The intent
// with the most matches wins; ties go to the one listed first.
const INTENTS = [
  { reply: "ai", words: ["ai", "llm", "gpt", "rag", "prompt", "genai", "machine learning", "ml", "openai", "gemini", "copilot", "chatbot", "artificial", "retrieval"], phrases: ["ai skill", "generative"] },
  { reply: "availability", words: ["available", "availability", "hire", "hiring", "freelance", "opportunit"], phrases: ["open to", "new role", "looking for", "notice period"] },
  { reply: "skills", words: ["stack", "skill", "tech", "language", "framework", "tool", "python", "react", "flask", "backend", "frontend", "database"], phrases: ["know"] },
  { reply: "experience", words: ["current", "role", "job", "work", "dckap", "company", "experience", "career", "position", "influx"], phrases: [] },
  { reply: "projects", words: ["project", "built", "build", "neoathlon", "visualizer", "portfolio", "made"], phrases: ["side project"] },
  { reply: "education", words: ["education", "degree", "study", "studying", "mca", "college", "university", "commerce", "masai", "qualification"], phrases: [] },
  { reply: "contact", words: ["contact", "email", "reach", "phone", "call", "linkedin", "github", "message"], phrases: ["get in touch"] },
  { reply: "location", words: ["where", "location", "based", "city", "live", "relocat", "remote"], phrases: [] },
  { reply: "resume", words: ["resume", "cv"], phrases: [] },
  { reply: "achievements", words: ["achiev", "award", "promot", "mentor", "recognition", "proud"], phrases: [] },
  { reply: "greet", words: ["hello", "hi", "hey", "namaste", "yo", "rusty"], phrases: ["good morning", "good evening", "who are you"] },
];

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const localReply = (question) => {
  const text = question.toLowerCase();
  let best = { score: 0, reply: "fallback" };

  INTENTS.forEach((intent) => {
    const score =
      intent.words.filter((word) => new RegExp(`\\b${escape(word)}`).test(text)).length +
      intent.phrases.filter((phrase) => text.includes(phrase)).length * 2;
    if (score > best.score) {
      best = { score, reply: intent.reply };
    }
  });

  return REPLIES[best.reply]();
};
