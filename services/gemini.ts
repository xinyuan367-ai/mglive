import { GoogleGenAI } from "@google/genai";

export const generateProductContent = async (productName: string, basicInfo: string): Promise<{ shortDescription: string; detailText: string }> => {
  // @ts-ignore
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const prompt = `
    I am creating a product listing for an e-commerce website.
    Product Name: ${productName}
    Basic Info: ${basicInfo}

    Please generate two things in JSON format:
    1. "shortDescription": A catchy, 2-sentence marketing hook.
    2. "detailText": A detailed, formatted HTML description (using <h3>, <p>, <ul>, <li> tags) describing features, benefits, and specifications. It should be at least 2 paragraphs long.

    Do not include markdown code blocks (like \`\`\`json). Just return the raw JSON object.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");

    const data = JSON.parse(text);
    return {
      shortDescription: data.shortDescription,
      detailText: data.detailText
    };

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};
