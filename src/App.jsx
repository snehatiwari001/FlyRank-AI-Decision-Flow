import { useCallback, useEffect, useState } from 'react'
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  Handle,
  Position,
  addEdge,
  applyNodeChanges,
  applyEdgeChanges,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'

const STORAGE_KEY = 'flyrank-ai-decision-flow'

const defaultNodes = [
  {
    id: 'start',
    type: 'decision',
    position: { x: 100, y: 150 },
    data: {
      label: 'Support Request?',
      prompt: 'Is this a support request?',
      status: 'idle',
    },
  },
  {
    id: 'support',
    type: 'decision',
    position: { x: 500, y: 50 },
    data: {
      label: 'Support Node',
      prompt: 'Does this request need technical support?',
      status: 'idle',
    },
  },
  {
    id: 'sales',
    type: 'decision',
    position: { x: 500, y: 280 },
    data: {
      label: 'Sales Node',
      prompt: 'Is this request related to purchasing?',
      status: 'idle',
    },
  },
]

const defaultEdges = [
  {
    id: 'start-support',
    source: 'start',
    target: 'support',
    label: 'YES',
    type: 'smoothstep',
    animated: false,
  },
  {
    id: 'start-sales',
    source: 'start',
    target: 'sales',
    label: 'NO',
    type: 'smoothstep',
    animated: false,
  },
]

function DecisionNode({ data }) {
  const statusStyles = {
    idle: 'border-slate-300 bg-white',
    running: 'border-blue-500 bg-blue-50',
    completed: 'border-green-500 bg-green-50',
    selected: 'border-purple-500 bg-purple-50',
    error: 'border-red-500 bg-red-50',
  }

  const status = data.status || 'idle'

  return (
    <div
      className={`relative w-64 rounded-xl border-2 p-4 shadow-md transition-all ${statusStyles[status] || statusStyles.idle}`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-3 !w-3 !bg-slate-500"
      />

      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          AI Decision
        </span>

        {status === 'running' && (
          <span className="text-xs font-medium text-blue-600">Running...</span>
        )}

        {status === 'completed' && (
          <span className="text-xs font-medium text-green-600">Done</span>
        )}
      </div>

      <div className="text-sm font-semibold text-slate-900">
        {data.label || 'Decision Node'}
      </div>

      <div className="mt-2 text-xs text-slate-500">
        {data.prompt || 'Enter a decision prompt'}
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!h-3 !w-3 !bg-slate-500"
      />
    </div>
  )
}

const nodeTypes = {
  decision: DecisionNode,
}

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
      nodes:
        Array.isArray(graph.nodes) && graph.nodes.length > 0
          ? graph.nodes
          : defaultNodes,
      edges: Array.isArray(graph.edges) ? graph.edges : defaultEdges,
    }
  } catch {
    return {
      nodes: defaultNodes,
      edges: defaultEdges,
    }
  }
}

function App() {
  const initialGraph = loadGraph()

  const [nodes, setNodes] = useState(initialGraph.nodes)
  const [edges, setEdges] = useState(initialGraph.edges)
  const [selectedNodeId, setSelectedNodeId] = useState('start')
  const [logs, setLogs] = useState([])
  const [isRunning, setIsRunning] = useState(false)

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        nodes,
        edges,
      }),
    )
  }, [nodes, edges])

  const onNodesChange = useCallback((changes) => {
    setNodes((currentNodes) => applyNodeChanges(changes, currentNodes))
  }, [])

  const onEdgesChange = useCallback((changes) => {
    setEdges((currentEdges) => applyEdgeChanges(changes, currentEdges))
  }, [])

  const onConnect = useCallback((connection) => {
    setEdges((currentEdges) =>
      addEdge(
        {
          ...connection,
          type: 'smoothstep',
          animated: false,
        },
        currentEdges,
      ),
    )
  }, [])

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
      type: 'decision',
      position: {
        x: 300 + nodes.length * 30,
        y: 150 + nodes.length * 30,
      },
      data: {
        label: 'New Decision Node',
        prompt: 'Is this condition true?',
        status: 'idle',
      },
    }

    setNodes((currentNodes) => [...currentNodes, newNode])
    setSelectedNodeId(id)

    setLogs((currentLogs) => [
      ...currentLogs,
      `Added node: ${id}`,
    ])
  }

  const resetGraph = () => {
    setNodes(defaultNodes)
    setEdges(defaultEdges)
    setSelectedNodeId('start')
    setLogs([])
    setIsRunning(false)
    localStorage.removeItem(STORAGE_KEY)
  }

  const clearLogs = () => {
    setLogs([])
  }

  const setNodeStatus = (nodeId, status) => {
    setNodes((currentNodes) =>
      currentNodes.map((node) =>
        node.id === nodeId
          ? {
              ...node,
              data: {
                ...node.data,
                status,
              },
            }
          : node,
      ),
    )
  }

  const setEdgeActive = (edgeId, active) => {
    setEdges((currentEdges) =>
      currentEdges.map((edge) =>
        edge.id === edgeId
          ? {
              ...edge,
              animated: active,
              style: active
                ? {
                    strokeWidth: 3,
                  }
                : undefined,
            }
          : edge,
      ),
    )
  }

  const runWorkflow = async () => {
    if (isRunning) return

    setIsRunning(true)
    setLogs([])

    setNodes((currentNodes) =>
      currentNodes.map((node) => ({
        ...node,
        data: {
          ...node.data,
          status: 'idle',
        },
      })),
    )

    setEdges((currentEdges) =>
      currentEdges.map((edge) => ({
        ...edge,
        animated: false,
        style: undefined,
      })),
    )

    const startNode = nodes.find((node) => node.id === 'start')

    if (!startNode) {
      setLogs(['Error: Start node was not found.'])
      setIsRunning(false)
      return
    }

    let currentNodeId = 'start'
    let stepNumber = 1

    while (currentNodeId) {
      const currentNode = nodes.find((node) => node.id === currentNodeId)

      if (!currentNode) break

      setNodeStatus(currentNode.id, 'running')

      setLogs((currentLogs) => [
        ...currentLogs,
        `Step ${stepNumber}: ${currentNode.data.prompt}`,
      ])

      await new Promise((resolve) => setTimeout(resolve, 1000))

      let decision = 'YES'

      if (currentNode.id === 'start') {
        decision = 'YES'
      } else if (currentNode.id === 'support') {
        decision = 'YES'
      } else if (currentNode.id === 'sales') {
        decision = 'NO'
      }

      setNodeStatus(currentNode.id, 'completed')

      setLogs((currentLogs) => [
        ...currentLogs,
        `AI decision: ${decision}`,
      ])

      const outgoingEdges = edges.filter(
        (edge) => edge.source === currentNode.id,
      )

      const selectedEdge = outgoingEdges.find(
        (edge) => edge.label?.toUpperCase() === decision,
      )

      if (!selectedEdge) {
        setLogs((currentLogs) => [
          ...currentLogs,
          `Workflow finished at ${currentNode.data.label}.`,
        ])

        break
      }

      setEdgeActive(selectedEdge.id, true)

      setLogs((currentLogs) => [
        ...currentLogs,
        `Following ${decision} path → ${selectedEdge.target}`,
      ])

      await new Promise((resolve) => setTimeout(resolve, 700))

      currentNodeId = selectedEdge.target
      stepNumber += 1
    }

    setIsRunning(false)
  }

  const exportWorkflow = () => {
    const workflow = {
      name: 'FlyRank AI Decision Flow',
      nodes,
      edges,
    }

    const blob = new Blob([JSON.stringify(workflow, null, 2)], {
      type: 'application/json',
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = 'flyrank-workflow.json'
    link.click()

    URL.revokeObjectURL(url)

    setLogs((currentLogs) => [
      ...currentLogs,
      'Workflow exported successfully.',
    ])
  }

  const importWorkflow = (event) => {
    const file = event.target.files?.[0]

    if (!file) return

    const reader = new FileReader()

    reader.onload = (loadEvent) => {
      try {
        const workflow = JSON.parse(loadEvent.target.result)

        if (!Array.isArray(workflow.nodes)) {
          throw new Error('Invalid nodes')
        }

        if (!Array.isArray(workflow.edges)) {
          throw new Error('Invalid edges')
        }

        setNodes(workflow.nodes)
        setEdges(workflow.edges)
        setSelectedNodeId(workflow.nodes[0]?.id || null)

        setLogs((currentLogs) => [
          ...currentLogs,
          'Workflow imported successfully.',
        ])
      } catch {
        setLogs((currentLogs) => [
          ...currentLogs,
          'Error: Invalid workflow JSON file.',
        ])
      }
    }

    reader.readAsText(file)

    event.target.value = ''
  }

  const selectedNode = nodes.find((node) => node.id === selectedNodeId)

  return (
    <div className="flex h-screen w-screen bg-slate-100">
      <div className="flex-1">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeClick={(_, node) => setSelectedNodeId(node.id)}
          fitView
          fitViewOptions={{
            padding: 0.2,
          }}
        >
          <Background />
          <MiniMap />
          <Controls />
        </ReactFlow>
      </div>

      <aside className="flex w-96 flex-col border-l bg-white p-5 shadow-lg">
        <h1 className="text-xl font-bold text-slate-900">
          AI Decision Flow
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Build and execute your AI decision workflow.
        </p>

        <div className="mt-5 space-y-2">
          <button
            onClick={addNode}
            className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
          >
            + Add Decision Node
          </button>

          <button
            onClick={runWorkflow}
            disabled={isRunning}
            className="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isRunning ? 'Running Workflow...' : '▶ Run Workflow'}
          </button>

          <button
            onClick={resetGraph}
            className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Reset Workflow
          </button>
        </div>

        <div className="mt-6">
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Selected Node
          </label>

          <div className="mb-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
            {selectedNode
              ? selectedNode.data.label
              : 'No node selected'}
          </div>

          <label className="mb-2 block text-sm font-medium text-slate-700">
            Prompt
          </label>

          <textarea
            value={selectedNode?.data.prompt || ''}
            onChange={updatePrompt}
            rows={5}
            className="w-full resize-none rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            placeholder="Enter an AI decision question..."
          />
        </div>

        <div className="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
          <strong>Decision rule:</strong> Each AI node should eventually
          return only YES or NO.
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            onClick={exportWorkflow}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Export JSON
          </button>

          <label className="cursor-pointer rounded-lg border border-slate-300 px-3 py-2 text-center text-xs font-medium text-slate-700 hover:bg-slate-50">
            Import JSON
            <input
              type="file"
              accept=".json,application/json"
              onChange={importWorkflow}
              className="hidden"
            />
          </label>
        </div>

        <div className="mt-5 flex min-h-0 flex-1 flex-col">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-800">
              Execution Logs
            </h2>

            <button
              onClick={clearLogs}
              className="text-xs text-slate-500 hover:text-slate-900"
            >
              Clear
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto rounded-lg bg-slate-950 p-3 font-mono text-xs text-slate-200">
            {logs.length === 0 ? (
              <div className="text-slate-500">
                No execution logs yet.
              </div>
            ) : (
              logs.map((log, index) => (
                <div key={index} className="mb-2">
                  {log}
                </div>
              ))
            )}
          </div>
        </div>

        <div className="mt-3 text-xs text-green-600">
          ✓ Workflow automatically saved locally
        </div>
      </aside>
    </div>
  )
}

export default App