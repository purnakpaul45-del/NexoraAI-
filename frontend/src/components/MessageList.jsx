import React, { useEffect } from 'react'
import { useSelector } from 'react-redux'
import MessageBubble from './MessageBubble'

const MessageList = () => {

  const { selectedConversation } = useSelector(
    state => state.conversation
  )

  const { messages = [] } = useSelector(
    state => state.message
  )

  useEffect(() => {
    console.log("Messages updated in Redux:", messages)
  }, [messages])

  return (
    <div className='flex-1 overflow-y-auto px-6 py-6 space-y-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>

      {!selectedConversation || messages.length === 0 ? (

        <div className='h-full flex flex-col items-center justify-center gap-4 text-center'>

          <div className='flex flex-col gap-1.5'>

            <h1 className='text-[20px] font-semibold text-slate-200 tracking-tight'>
              NexoraAI
            </h1>

            <p className='text-[15px] font-semibold text-slate-400 tracking-tight'>
              How can I help you?
            </p>

            <p className='text-[13px] font-semibold text-slate-600 max-w-[260px] leading-relaxed'>
              Ask me anything — code, ideas, explanations, or just a quick question.
            </p>

          </div>

        </div>

      ) : (

        <div className='space-y-5'>

          {messages.map((msg, index) => (

            <MessageBubble
              key={msg._id || msg.id || index}

              // Message
              role={msg.role}
              content={msg.content || msg.text || msg.aiResponse || ""}

              // PDF
              pdfUrl={msg.pdfUrl}
              filename={msg.filename}

              // PowerPoint
              pptUrl={msg.pptUrl}
              pptFilename={msg.pptFilename}
              pptData={msg.pptData}

              // Image generation and image analysis
              images={
                Array.isArray(msg.images)
                  ? msg.images
                  : []
              }

              imageGenerated={msg.imageGenerated === true}

            />

          ))}

        </div>

      )}

    </div>
  )
}

export default MessageList