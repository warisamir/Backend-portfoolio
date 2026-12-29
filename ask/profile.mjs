// The only facts the assistant may use. The browser matches questions against
// them when the model is unavailable, and the API sends them to the model.
export const FACTS = [
  {
    keys: ["who", "about", "yourself", "introduce", "summary", "waris", "profile", "based", "location", "located", "city", "live", "lives", "kaam", "kaun", "kya"],
    answer: "Waris Amir is a backend software engineer at M2P Fintech in Bengaluru, India. There he builds Java and Spring Boot systems for a lending platform. In his own projects, he builds LLM agents in Python.",
  },
  {
    keys: ["experience", "years", "career", "worked", "history", "jobs", "companies", "company", "employer", "last", "previous", "long"],
    answer: "Waris has worked in software engineering roles since January 2025: TheBingeTown (January to April 2025), CrashPlan (July 2025 to June 2026) and M2P Fintech (August 2026 to present). Before that he was a backend engineer intern at Smollan Group from May to November 2024.",
  },
  {
    keys: ["m2p", "fintech", "lending", "loan", "current", "currently", "now", "payments"],
    answer: "At M2P Fintech, Waris builds backend features for a lending platform in Java and Spring Boot, on MySQL and Oracle. He built a co-lending repayment schedule API and an originator onboarding API, made credit bureau timeouts configurable to stop connection pool exhaustion and pod restarts, and led six root-cause investigations.",
  },
  {
    keys: ["crashplan", "backup", "multi-tenant", "tenant", "saas", "admin", "gateway"],
    answer: "At CrashPlan, Waris built a multi-tenant admin tool in React and Spring Boot, API gateway features with JWT, Azure AD role-based access and Azure Key Vault, and Kafka retry and recovery workflows. He also moved the client job scheduler from a legacy Spring monolith to Spring Boot microservices using Quartz.",
  },
  {
    keys: ["bingetown", "thebingetown", "binge", "coupon", "coupons", "booking", "billing", "gpay"],
    answer: "At TheBingeTown, Waris built a wrapper API for coupon redemption and integrated it with Google Pay, so discounts apply at payment. He also extended booking add-ons to be priced by quantity, weight and customization, added audit tracking for booking updates, and brought gift sales into the billing workflow.",
  },
  {
    keys: ["smollan", "intern", "internship", "fastapi", "leaderboard", "whatsapp"],
    answer: "As a backend engineer intern at Smollan Group, Waris built about 60 REST APIs from scratch in Node.js, for features including a leaderboard and a WhatsApp-style chat system. He then helped move that backend to Python and FastAPI within one week. He helped trace an issue affecting several micro-frontends to its root cause, containerized the services with Docker, moved deployments to Google Cloud Run, and set up a primary-replica architecture.",
  },
  {
    keys: ["java", "spring", "boot", "kafka", "backend", "microservices", "hibernate", "quartz"],
    answer: "Java and Spring Boot are Waris's main tools. He uses them at M2P Fintech for lending APIs, and used them at CrashPlan for Kafka retry and recovery workflows, API gateway features and a job scheduler migration to microservices.",
  },
  {
    keys: ["design", "architecture", "distributed", "scalable", "scale", "monolith"],
    answer: "Waris's system design work includes moving a job scheduler from a legacy Spring monolith to microservices, a multi-tenant admin tool, and Kafka retry and recovery workflows at CrashPlan. As an intern at Smollan Group, he set up a primary-replica architecture.",
  },
  {
    keys: ["ai", "llm", "agent", "agents", "rag", "claude", "embeddings", "repo", "autonomous", "genai", "vector"],
    answer: "Waris built Repo Agent, an open-source LLM agent in Python that is still an alpha. It uses retrieval-augmented generation (RAG) and tool calling to look for the root cause of problems in a code repository, and must cite file and line evidence. In a 15-question test on its own code, the right file was in the top 5 for 12 questions, against 5 for identifier search. That test measures finding the right file, not whether the root cause is correct.",
  },
  {
    keys: ["project", "projects", "built", "portfolio", "latency", "pharmacy", "nearpharma", "market", "binance", "fitness", "generator", "demo"],
    answer: "Waris's projects include Repo Agent (an LLM agent for code investigation), Latency Budget Tracker (a demo that checks p95 latency for six request stages), Market Data Platform (live Binance data over a REST API), NearPharma (nearby pharmacies from coordinates), Fitness API (Spring Cloud microservices), and an AI Website Generator backend.",
  },
  {
    keys: ["node", "nodejs", "node.js", "typescript", "javascript", "express", "rescord", "kube", "credential", "chat"],
    answer: "Waris built about 60 REST APIs in Node.js as an intern at Smollan Group. Two of his projects also use it: Kube Credential, written in TypeScript, and Rescord, a 2023 chat app in JavaScript. Since then he has worked mainly in Java and Spring Boot.",
  },
  {
    keys: ["react", "frontend", "front-end", "fullstack", "full-stack", "ui"],
    answer: "Waris is mainly a backend engineer, but he built a multi-tenant admin tool in React and Spring Boot at CrashPlan, and uses React in several projects, including Latency Budget Tracker and Rescord.",
  },
  {
    keys: ["open-source", "opensource", "keycloak", "contribution", "contributions", "pull", "github", "achievement", "achievements", "accomplishment"],
    answer: "Waris has a merged pull request in Keycloak (#55836, December 2026). It made the output of kc.sh build reproducible by replacing unordered maps and sets with ordered ones, with a regression test. Classes that differed between builds went from 2 of 1,511 to 0.",
  },
  {
    keys: ["cloud", "aws", "amazon", "ec2", "lambda", "cloudfront", "cloudwatch", "route53", "gcp", "google", "gcr", "bigquery", "cloudsql", "iam"],
    answer: "On AWS, Waris has worked with EC2, Lambda, CloudFront, CloudWatch and Route 53. On Google Cloud, he has worked with Cloud Run, Compute Engine, Container Registry (GCR), Cloud SQL, BigQuery and IAM.",
  },
  {
    keys: ["skills", "skill", "python", "strength", "strengths", "strongest", "stack", "technologies", "tools", "languages", "databases", "database", "sql", "docker"],
    answer: "Waris works with Java, Python, SQL, JavaScript and TypeScript; Spring Boot, FastAPI and React; Kafka, Redis and Quartz; MySQL and MongoDB; and Docker, GitHub Actions, and selected AWS and Google Cloud services. He is still learning Kubernetes.",
  },
  {
    keys: ["kubernetes", "k8s", "learning"],
    answer: "Waris is still learning Kubernetes. He has no professional experience with it listed here.",
  },
  {
    keys: ["leetcode", "geeksforgeeks", "gfg", "dsa", "algorithms", "contest", "competitive", "problem", "problems"],
    answer: "Waris has solved more than 1,190 problems on LeetCode and ranked 763 of 30,000+ in a Biweekly Contest. He has also solved 719 problems on GeeksforGeeks.",
  },
  {
    keys: ["education", "degree", "college", "university", "study", "studied", "btech", "graduate"],
    answer: "Waris has a B.Tech in Information Technology from ABES Engineering College, Ghaziabad (2020 to 2024).",
  },
  {
    keys: ["hire", "hiring", "available", "open", "role", "roles", "contact", "email", "reach", "resume", "cv", "linkedin"],
    answer: "Waris is open to backend, full-stack and AI engineering roles. Email is the best way to reach him: the address and his resume are in the Contact section of this page.",
  },
];

export const UNKNOWN =
  "I don't have that information about Waris. Please ask him by email: the address is in the Contact section of this page.";

export const GREETING = "Hi! I'm Waris's robot. Ask me about his work, projects or skills.";
const GREETS = new Set("hi hii hello hey hola namaste namaskar good morning afternoon evening there robot".split(" "));

const STOP = new Set(
  "a an and are at can could did do does for from has have he her his how i in is it me of on or tell that the there they this to us was what when where which will with would you your any much many use used uses using".split(" "),
);
const GENERAL = new Set("about experience worked project projects built skills tools open role roles problem problems current now kya company last".split(" "));
const PRIVATE = /\b(salary|ctc|pay|paid|package|compensation|notice|visa|sponsor\w*|relocat\w*|age|old|married|religion|address|phone|number)\b/i;

/** Best prewritten answer for a question, a greeting, or UNKNOWN when nothing fits. */
export function answerFromFacts(question) {
  if (PRIVATE.test(question)) return UNKNOWN;
  const words = question
    .toLowerCase()
    .replace(/open source/g, "open-source")
    .replace(/full stack/g, "full-stack")
    .replace(/[^a-z0-9.\-\s]/g, " ")
    .split(/\s+/)
    .map((word) => word.replace(/^[.\-]+|[.\-]+$/g, ""))
    .filter((word) => word && !STOP.has(word));
  const said = question.toLowerCase().match(/[a-z]+/g) ?? [];
  if (/^\s*(नमस्ते|नमस्कार|हैलो|हेलो)[\s!।]*$/.test(question) || (said.length && said.every((word) => GREETS.has(word)))) return GREETING;
  let best = null;
  let bestScore = 0;
  for (const fact of FACTS) {
    let score = 0;
    for (const word of new Set(words)) {
      // Specific words such as "java" beat general ones such as "experience".
      if (fact.keys.includes(word)) score += word === "waris" ? 0.5 : GENERAL.has(word) ? 1 : 3;
    }
    if (score > bestScore) {
      best = fact;
      bestScore = score;
    }
  }
  const onlyName = words.length > 1 && bestScore < 1;
  return best && !onlyName ? best.answer : UNKNOWN;
}
