export interface Language {
  slug: string;
  name: string;
  /** Path segment GitHub uses on /trending/<x>. */
  gh: string;
}

export const LANGUAGES: Language[] = [
  { slug: "python", name: "Python", gh: "python" },
  { slug: "typescript", name: "TypeScript", gh: "typescript" },
  { slug: "javascript", name: "JavaScript", gh: "javascript" },
  { slug: "rust", name: "Rust", gh: "rust" },
  { slug: "go", name: "Go", gh: "go" },
  { slug: "java", name: "Java", gh: "java" },
  { slug: "cpp", name: "C++", gh: "c++" },
  { slug: "c", name: "C", gh: "c" },
  { slug: "csharp", name: "C#", gh: "c#" },
  { slug: "dart", name: "Dart", gh: "dart" },
  { slug: "kotlin", name: "Kotlin", gh: "kotlin" },
  { slug: "swift", name: "Swift", gh: "swift" },
  { slug: "php", name: "PHP", gh: "php" },
  { slug: "zig", name: "Zig", gh: "zig" },
  { slug: "shell", name: "Shell", gh: "shell" },
  { slug: "jupyter", name: "Jupyter Notebook", gh: "jupyter-notebook" },
];

export function findLanguage(slug: string | null | undefined): Language | undefined {
  if (!slug) return undefined;
  return LANGUAGES.find((l) => l.slug === slug.toLowerCase());
}

export interface Category {
  slug: string;
  name: string;
  short: string;
  blurb: string;
  /** GitHub topics used for the "new this week" search. Keep to 2 to save API quota. */
  topics: string[];
  /** Matched against "name description" of trending repos. */
  match: RegExp;
}

export const CATEGORIES: Category[] = [
  {
    slug: "ai",
    name: "AI & Machine Learning",
    short: "AI",
    blurb: "LLMs, agents, RAG, MCP servers, model tooling and everything else the AI gold rush is shipping.",
    topics: ["llm", "ai-agents"],
    match:
      /\b(ai|llms?|gpt|agents?|agentic|models?|diffusion|rag|mcp|claude|openai|gemini|llama|transformers?|neural|machine[- ]learning|deep[- ]learning|ml|inference|prompts?|embeddings?|copilot|chatbot|vlm|asr|tts)\b/i,
  },
  {
    slug: "devtools",
    name: "Developer Tools",
    short: "Dev tools",
    blurb: "CLIs, editors, terminals, linters, debuggers and the plumbing that makes developers faster.",
    topics: ["cli", "developer-tools"],
    match:
      /\b(cli|terminal|editor|ide|lsp|debugger|linter|formatter|compiler|git|neovim|vim|vscode|plugin|sdk|devtools?|tui|shell|build tool|bundler|package manager|testing)\b/i,
  },
  {
    slug: "web",
    name: "Web & Frontend",
    short: "Web",
    blurb: "Frameworks, UI kits, CSS and browser tech for people who ship to the web.",
    topics: ["react", "nextjs"],
    match: /\b(react|vue|svelte|angular|next\.?js|nuxt|astro|css|tailwind|frontend|front-end|web ?app|browser|html|ui components?|design system)\b/i,
  },
  {
    slug: "mobile",
    name: "Mobile",
    short: "Mobile",
    blurb: "Android, iOS, Flutter and React Native projects worth a look.",
    topics: ["flutter", "android"],
    match: /\b(android|ios|iphone|flutter|react native|swiftui|jetpack|kotlin multiplatform|mobile)\b/i,
  },
  {
    slug: "devops",
    name: "DevOps & Cloud",
    short: "DevOps",
    blurb: "Kubernetes, containers, observability, CI/CD and infrastructure as code.",
    topics: ["kubernetes", "devops"],
    match: /\b(kubernetes|k8s|docker|containers?|devops|terraform|ansible|helm|ci\/cd|observability|monitoring|prometheus|grafana|cloud|serverless|infra(structure)?)\b/i,
  },
  {
    slug: "self-hosted",
    name: "Self-hosted",
    short: "Self-hosted",
    blurb: "Run it yourself. Homelab apps, open-source alternatives and privacy-first services.",
    topics: ["self-hosted", "homelab"],
    match: /\b(self[- ]?host(ed|able)?|homelab|home server|open[- ]source alternative|privacy|local[- ]first)\b/i,
  },
  {
    slug: "security",
    name: "Security",
    short: "Security",
    blurb: "Pentesting, offensive and defensive tooling, CTFs and supply-chain security.",
    topics: ["security", "cybersecurity"],
    match: /\b(security|pentest(ing)?|exploit|vulnerabilit(y|ies)|cve|malware|red team|blue team|ctf|osint|reverse engineering|fuzz(ing|er)?|forensics|firewall|encryption)\b/i,
  },
  {
    slug: "data",
    name: "Databases & Data",
    short: "Data",
    blurb: "Databases, query engines, data pipelines and analytics.",
    topics: ["database", "data-engineering"],
    match: /\b(database|db|sql|postgres(ql)?|sqlite|redis|duckdb|clickhouse|vector (db|database|store)|etl|data pipeline|analytics|dataframe|olap|search engine)\b/i,
  },
];

export function findCategory(slug: string | null | undefined): Category | undefined {
  if (!slug) return undefined;
  return CATEGORIES.find((c) => c.slug === slug);
}

export function categoriesFor(text: string): Category[] {
  return CATEGORIES.filter((c) => c.match.test(text));
}
