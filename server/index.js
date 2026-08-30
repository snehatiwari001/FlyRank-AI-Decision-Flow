import dotenv from "dotenv"

dotenv.config()

const { default: express } = await import("express")
const { serve } = await import("inngest/express")
const { inngest } = await import("./inngest/client.js")
const { executeWorkflow } = await import("./inngest/functions.js")

const app = express()
const PORT = process.env.SERVER_PORT || 3001

app.use(express.json())

app.use(
  "/api/inngest",
  serve({
    client: inngest,
    functions: [executeWorkflow],
  }),
)

app.get("/health", (req, res) => {
  res.json({ status: "ok" })
})

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`)
})
