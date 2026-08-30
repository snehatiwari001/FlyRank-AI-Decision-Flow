import { inngest } from "./client.js"

export const executeWorkflow = inngest.createFunction(
  {
    id: "execute-ai-workflow",
    triggers: [{ event: "workflow/execute" }],
  },
  async ({ event, step }) => {
    return await step.run("start-workflow", async () => {
      return {
        status: "started",
        workflow: event.data,
      }
    })
  },
)
