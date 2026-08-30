import { useCallback, useEffect, useState } from 'react'
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  addEdge,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'

const STORAGE_KEY = 'flyrank-ai-decision-flow'

const defaultNodes = [
  {
    id: 'start',
    position: { x: 100, y: 150 },
    data: {
      label: 'Is this a support request?',
      prompt: 'Is this a support request?',
    },
  },
  {
    id: 'support',
    position: { x: 450, y: 50 },
    data: {
      label: 'Support Node',
      prompt: 'Does this request need technical support?',
    },
  },
  {
    id: 'sales',
    position: { x: 450, y: 250 },
    data: {
      label: 'Sales Node',
      prompt: 'Is this request related to purchasing?',
    },
  },
]

const defaultEdges = [
  {
    id: 'start-support',
    source: 'start',
    target: 'support',
    label: 'YES',
  },
  {
    id: 'start-sales',
    source: 'start',
    target: 'sales',
    label: 'NO',
  },
]

function loadGraph() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)

    if (!saved) {
      return {
        nodes: defaultNodes,
        edges: defaultEdges,
      }
    }

    const graph = JSON.parse(saved)

    return {
      nodes: graph.nodes || defaultNodes,
      edges: graph.edges || defaultEdges,
    }
  } catch {
    return {
      nodes: defaultNodes,
      edges: defaultEdges,
    }
  }
}

function App() {
  const savedGraph = loadGraph()

  const [nodes, setNodes] = useState(savedGraph.nodes)
  const [edges, setEdges] = useState(savedGraph.edges)
  const [selectedNodeId, setSelectedNodeId] = useState('start')

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        nodes,
        edges,
      }),
    )
  }, [nodes, edges])

  const onConnect = useCallback(
    (connection) => {
      setEdges((currentEdges) => addEdge(connection, currentEdges))
    },
    [],
  )

  const updatePrompt = (event) => {
    const prompt = event.target.value

    setNodes((currentNodes) =>
      currentNodes.map((node) =>
        node.id === selectedNodeId
          ? {
              ...node,
              data: {
                ...node.data,
                prompt,
                label: prompt || 'Decision Node',
              },
            }
          : node,
      ),
    )
  }

  const addNode = () => {
    const id = `node-${Date.now()}`

    const newNode = {
      id,
      position: {
        x: 250 + nodes.length * 40,
        y: 150 + nodes.length * 40,
      },
      data: {
        label: 'New Decision Node',
        prompt: 'Is this condition true?',
      },
    }

    setNodes((currentNodes) => [...currentNodes, newNode])
    setSelectedNodeId(id)
  }

  const resetGraph = () => {
    setNodes(defaultNodes)
    setEdges(defaultEdges)
    setSelectedNodeId('start')
    localStorage.removeItem(STORAGE_KEY)
  }

  return (
    <div className="flex h-screen w-screen bg-slate-100">
      <div className="flex-1">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={(changes) => {
            setNodes((currentNodes) =>
              currentNodes.map((node) => {
                const change = changes.find((item) => item.id === node.id)

                if (!change) return node

                if (change.type === 'position' && change.position) {
                  return {
                    ...node,
                    position: change.position,
                  }
                }

                return node
              }),
            )
          }}
          onEdgesChange={(changes) => {
            setEdges((currentEdges) =>
              currentEdges.filter(
                (edge) =>
                  !changes.some(
                    (change) =>
                      change.type === 'remove' && change.id === edge.id,
                  ),
              ),
            )
          }}
          onConnect={onConnect}
          onNodeClick={(_, node) => setSelectedNodeId(node.id)}
          fitView
        >
          <Background />
          <MiniMap />
          <Controls />
        </ReactFlow>
      </div>

      <aside className="w-80 border-l bg-white p-5 shadow-lg">
        <h1 className="mb-2 text-xl font-bold text-slate-900">
          AI Decision Flow
        </h1>

        <p className="mb-6 text-sm text-slate-500">
          Build and edit your AI decision workflow.
        </p>

        <button
          onClick={addNode}
          className="mb-3 w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
        >
          + Add Decision Node
        </button>

        <button
          onClick={resetGraph}
          className="mb-6 w-full rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Reset Workflow
        </button>

        <label className="mb-2 block text-sm font-medium text-slate-700">
          Prompt
        </label>

        <textarea
          value={
            nodes.find((node) => node.id === selectedNodeId)?.data.prompt || ''
          }
          onChange={updatePrompt}
          rows={6}
          className="w-full rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-slate-500"
          placeholder="Enter an AI decision question..."
        />

        <div className="mt-6 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
          The AI will later answer this prompt with only YES or NO.
        </div>

        <div className="mt-4 text-xs text-green-600">
          ? Workflow automatically saved locally
        </div>
      </aside>
    </div>
  )
}

export default App
