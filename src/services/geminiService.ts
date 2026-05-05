import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export const models = {
  flash: "gemini-3-flash-preview",
};

export async function generateStudyPlan(topic: string) {
  const response = await ai.models.generateContent({
    model: models.flash,
    contents: `You are a world-class CS tutor. Create a structured study plan for the topic: "${topic}".
Return exactly 4 sections. Ensure content is accurate and professional.`,
    config: {
      systemInstruction: "You are a specialized CS tutor that creates active recall study modules.",
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          topic: { type: Type.STRING },
          sections: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                content: { type: Type.STRING },
                question: { type: Type.STRING },
                answer: { type: Type.STRING },
                hint: { type: Type.STRING },
              },
              required: ["title", "content", "question", "answer", "hint"],
            },
          },
        },
        required: ["topic", "sections"],
      },
    },
  });

  if (!response.text) {
    throw new Error("No response text received from Gemini");
  }

  return JSON.parse(response.text.trim());
}

export async function evaluateAnswer(question: string, correctAnswer: string, studentAnswer: string) {
  const response = await ai.models.generateContent({
    model: models.flash,
    contents: `Question: "${question}"
Expected Answer: "${correctAnswer}"
Student's Answer: "${studentAnswer}"`,
    config: {
      systemInstruction: "You are a strict but encouraging CS tutor. Compare the student's answer to the expected answer. If they are conceptually the same, mark it correct.",
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          correct: { type: Type.BOOLEAN },
          feedback: { type: Type.STRING },
        },
        required: ["correct", "feedback"],
      },
    },
  });

  if (!response.text) {
    throw new Error("No response text received from Gemini");
  }

  return JSON.parse(response.text.trim());
}

export async function getQuickHint(question: string) {
  const response = await ai.models.generateContent({
    model: models.flash,
    contents: `Question: "${question}". Give a short, helpful hint for a student struggling with this question without giving away the direct answer. 1 sentence maximum.`,
  });
  
  return response.text || "Try thinking about the core definition.";
}
