#!/usr/bin/env node
// Creates a high-priority "Book a vision check" task in the Todoist Health project,
// due 2 years from the date of creation (2028-04-27).

const TOKEN = process.env.TODOIST_API_TOKEN;
if (!TOKEN) {
  console.error("Error: TODOIST_API_TOKEN environment variable is not set.");
  console.error("Get your token from: https://app.todoist.com/app/settings/integrations/developer");
  process.exit(1);
}

const BASE = "https://api.todoist.com/rest/v2";
const HEADERS = {
  Authorization: `Bearer ${TOKEN}`,
  "Content-Type": "application/json",
};

async function findProject(name) {
  const res = await fetch(`${BASE}/projects`, { headers: HEADERS });
  if (!res.ok) throw new Error(`Failed to list projects: ${res.status} ${await res.text()}`);
  const projects = await res.json();
  const match = projects.find((p) => p.name.toLowerCase() === name.toLowerCase());
  if (!match) throw new Error(`Project "${name}" not found. Available: ${projects.map((p) => p.name).join(", ")}`);
  return match;
}

async function createTask({ content, projectId, priority, dueDate }) {
  const res = await fetch(`${BASE}/tasks`, {
    method: "POST",
    headers: HEADERS,
    body: JSON.stringify({
      content,
      project_id: projectId,
      priority, // 4 = P1 (highest), 3 = P2, 2 = P3, 1 = P4
      due_date: dueDate,
    }),
  });
  if (!res.ok) throw new Error(`Failed to create task: ${res.status} ${await res.text()}`);
  return res.json();
}

async function main() {
  const project = await findProject("Health");
  console.log(`Found project: ${project.name} (id: ${project.id})`);

  const task = await createTask({
    content: "Book a vision check",
    projectId: project.id,
    priority: 4, // P1 - highest priority
    dueDate: "2028-04-27",
  });

  console.log(`Task created successfully!`);
  console.log(`  ID:       ${task.id}`);
  console.log(`  Content:  ${task.content}`);
  console.log(`  Project:  ${project.name}`);
  console.log(`  Priority: P1 (highest)`);
  console.log(`  Due:      ${task.due?.date}`);
  console.log(`  URL:      ${task.url}`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
