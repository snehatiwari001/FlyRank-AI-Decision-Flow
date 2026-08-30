import { inngest } from "./client.js"

export const executeWorkflow = inngest.createFunction(
  {
    id: "execute-ai-workflow",
    triggers: [{ event: "workflow/execute" }],
  },
  async ({ event, step }) => {
    const aiResponse = await step.run("ask-ai", async () => {
      return `Decision: Yes, learning Python first is recommended before starting AI development. Python is widely used for AI, machine learning, data science, and automation.`
    })

    return {
      status: "completed",
      input: event.data,
      aiResponse,
    }
  },
)
