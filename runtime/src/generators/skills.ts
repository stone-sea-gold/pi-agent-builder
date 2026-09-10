import type { CapabilityGenerator } from "../generator/types.js";
import { loadTemplateFiles } from "./template-loader.js";

const FILES = ["skills/README.md", "skills/_example/SKILL.md"];

export const skillsGenerator: CapabilityGenerator = {
  id: "capability.skills",
  name: "Skills Generator",
  version: "0.1.0",
  generate() {
    return loadTemplateFiles("skills", FILES);
  },
};
