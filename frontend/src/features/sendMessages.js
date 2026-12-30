import api from '../../utils/axios'

export const sendMessages = async (payload) => {
    try {
        console.log("Request Payload:", payload)

        const { data } = await api.post("/api/agent/chat", payload)

        console.log("API Response:", data)

        // Preserve all response properties
        const response = {
            ...data,

            // AI response text
            aiResponse: data.aiResponse || data.answer || "",

            // Generated or uploaded images
            images: Array.isArray(data.images)
                ? data.images
                : [],

            // Image generation status
            imageGenerated: data.imageGenerated === true,

            // PDF
            pdfUrl: data.pdfUrl || null,
            filename: data.filename || null,

            // PowerPoint
            pptUrl: data.pptUrl || null,
            pptFilename: data.pptFilename || null,
            pptData: data.pptData || null
        }

        console.log("Processed AI Response:", response)

        return response

    } catch (error) {
        console.error("Error Message:", error.message)
        console.error("Status Code:", error.response?.status)
        console.error("Backend Error:", error.response?.data)

        throw error
    }
}

export default sendMessages