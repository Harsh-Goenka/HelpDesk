import { readFileSync } from "node:fs";
const part = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
// The page header already says what the title and first line say.
const withoutIntro = (md) => md.slice(md.indexOf("\n## ") + 1);

export default {
  repo: "https://github.com/Harsh-Goenka/HelpDesk",
  assets: ["diagrams", "web/fonts"],
  pages: [
    {
      source: "DESIGN.md",
      file: "index.html",
      title: "HelpDesk system design",
      description: "How HelpDesk handles permissions, two people editing one ticket and repeated requests.",
      heading: "Two agents reach for the same ticket. Only one should get it.",
      intro: "HelpDesk is a support ticket system. This is how it is built, why it is built that way, and what is still missing.",
      designCurrent: 'aria-current="page"',
      srsCurrent: "",
      demo: part("demo.html"),
      prepare: withoutIntro,
    },
    {
      source: "SRS.md",
      file: "requirements.html",
      title: "HelpDesk requirements",
      description: "What HelpDesk must do, for whom, and how each requirement is checked.",
      heading: "What HelpDesk must do",
      intro: "The software requirements: who it is for, what it has to do, how well, and how each point is checked.",
      designCurrent: "",
      srsCurrent: 'aria-current="page"',
      demo: "",
      prepare: withoutIntro,
    },
  ],
};
