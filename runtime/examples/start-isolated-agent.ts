import { IsolationManager, createLocalProcessBackend } from "../src/index.js";

const manager = new IsolationManager();
manager.registerBackend(createLocalProcessBackend());

const agent = await manager.createInstance("local-process", {
  id: "example-agent",
  cwd: "/tmp/pi-agent-example",
  piHome: "/tmp/pi-agent-example/.pi",
  command: process.execPath,
  args: ["-e", "console.log('isolated agent started')"],
});

console.log(`Started agent ${agent.id} with pid ${agent.pid}`);
await new Promise((resolve) => setTimeout(resolve, 500));
await manager.destroyInstance(agent);
console.log("Stopped agent");
