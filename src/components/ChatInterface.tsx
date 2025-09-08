import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'

interface Message {
  id: string
  content: string
  isUser: boolean
  timestamp: Date
}

interface ChatResponse {
  message: string
}

// Función para llamar al servidor de chat
async function sendMessage(message: string, params: ChatParams): Promise<ChatResponse> {
  const response = await fetch('https://llm-bootcamp.cardor.dev/api/completion', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      input: message,
      params: {
        temperature: params.temperature,
        top_p: params.top_p,
        top_k: params.top_k,
        reasoning_effort: params.reasoning_effort,
      },
    }),
  })

  if (!response.ok) {
    throw new Error('Error al enviar mensaje')
  }

  const data = await response.json()
  return { message: data.message || data.content || 'Sin respuesta' }
}

interface ChatParams {
  temperature: number
  top_p?: number
  top_k?: number
  reasoning_effort: 'high' | 'medium' | 'low' | 'minimal'
}

export default function ChatInterface() {
  const [messages, setMessages] = useState<Array<Message>>([])
  const [inputValue, setInputValue] = useState('')
  const [showConfig, setShowConfig] = useState(false)
  const [params, setParams] = useState<ChatParams>({
    temperature: 0.7,
    top_p: 0.9,
    top_k: undefined,
    reasoning_effort: 'medium',
  })

  const chatMutation = useMutation({
    mutationFn: (message: string) => sendMessage(message, params),
    onSuccess: (data) => {
      const botMessage: Message = {
        id: Date.now().toString() + '-bot',
        content: data.message,
        isUser: false,
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, botMessage])
    },
    onError: (error: any) => {
      const errorMessage: Message = {
        id: Date.now().toString() + '-error',
        content: `❌ Error: ${error.message}`,
        isUser: false,
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMessage])
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputValue.trim() || chatMutation.isPending) return

    const userMessage: Message = {
      id: Date.now().toString(),
      content: inputValue,
      isUser: true,
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    chatMutation.mutate(inputValue)
    setInputValue('')
  }

  const clearChat = () => setMessages([])

  const toggleConfig = () => setShowConfig((prev) => !prev)

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 p-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🤖</span>
          <h1 className="text-xl font-semibold text-gray-800">Chat Assistant</h1>
        </div>
        <button
          onClick={clearChat}
          className="px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded-md transition-colors flex items-center gap-1"
        >
          🗑️ Limpiar
        </button>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="text-center text-gray-500 mt-20">
            <span className="text-4xl block mb-2">💬</span>
            <p>¡Hola! Escribe un mensaje para comenzar.</p>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.isUser ? 'justify-end' : 'justify-start'}`}
            >
              <div className="flex items-start gap-2 max-w-xs md:max-w-md lg:max-w-lg">
                {!message.isUser && (
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                    🤖
                  </div>
                )}
                <div
                  className={`px-4 py-2 rounded-lg ${
                    message.isUser
                      ? 'bg-blue-500 text-white rounded-br-sm'
                      : 'bg-white border border-gray-200 rounded-bl-sm'
                  }`}
                >
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
                  <p className={`text-xs mt-1 ${message.isUser ? 'text-blue-100' : 'text-gray-500'}`}>
                    {message.timestamp.toLocaleTimeString()}
                  </p>
                </div>
                {message.isUser && (
                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                    👤
                  </div>
                )}
              </div>
            </div>
          ))
        )}
        {chatMutation.isPending && (
          <div className="flex justify-start">
            <div className="flex items-start gap-2">
              <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">🤖</div>
              <div className="bg-white border border-gray-200 rounded-lg rounded-bl-sm px-4 py-2">
                <div className="flex items-center gap-1">
                  <span className="text-sm text-gray-500">Escribiendo</span>
                  <div className="flex gap-1">
                    <div className="w-1 h-1 bg-gray-400 rounded-full animate-bounce"></div>
                    <div className="w-1 h-1 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-1 h-1 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="bg-white border-t border-gray-200 p-4">
        <form onSubmit={handleSubmit} className="flex flex-col gap-2">
          {/* Configuracion */}
          {showConfig && (
            <div className="flex flex-wrap gap-2 p-2 border rounded-md bg-gray-50">
              <div>
                <label className="text-sm">Temperature [0-2]</label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  max={2}
                  value={params.temperature}
                  onChange={(e) =>
                    setParams((prev) => ({ ...prev, temperature: Math.min(2, Math.max(0, parseFloat(e.target.value))) }))
                  }
                  className="w-20 border rounded px-2 py-1"
                />
              </div>
              <div>
                <label className="text-sm">Top-p [0-1]</label>
                <input
                  type="number"
                  step="0.05"
                  min={0}
                  max={1}
                  value={params.top_p ?? ''}
                  disabled={params.top_k !== undefined}
                  onChange={(e) =>
                    setParams((prev) => ({ ...prev, top_p: parseFloat(e.target.value) }))
                  }
                  className="w-20 border rounded px-2 py-1"
                />
              </div>
              <div>
                <label className="text-sm">Top-k [0-20]</label>
                <input
                  type="number"
                  step={1}
                  min={0}
                  max={20}
                  value={params.top_k ?? ''}
                  disabled={params.top_p !== undefined}
                  onChange={(e) =>
                    setParams((prev) => ({ ...prev, top_k: parseInt(e.target.value) }))
                  }
                  className="w-20 border rounded px-2 py-1"
                />
              </div>
              <div>
                <label className="text-sm">Reasoning effort</label>
                <select
                  value={params.reasoning_effort}
                  onChange={(e) =>
                    setParams((prev) => ({ ...prev, reasoning_effort: e.target.value as ChatParams['reasoning_effort'] }))
                  }
                  className="border rounded px-2 py-1"
                >
                  <option value="minimal">Minimal</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>
          )}

          <div className="flex gap-2">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Escribe tu mensaje..."
              disabled={chatMutation.isPending}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100"
            />
            <button
              type="button"
              onClick={toggleConfig}
              className="px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded-md transition-colors flex items-center gap-1"
            >
              ⚙️ Configuración
            </button>
            <button
              type="submit"
              disabled={!inputValue.trim() || chatMutation.isPending}
              className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-1"
            >
              <span>📤</span> Enviar
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
