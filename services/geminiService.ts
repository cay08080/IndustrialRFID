
import { GoogleGenAI, Type } from "@google/genai";
import { Bundle } from "../types";

const getAIClient = () => {
  const apiKey = (typeof process !== 'undefined' && process.env?.API_KEY) || '';
  return new GoogleGenAI({ apiKey });
};

export async function analyzeInventory(bundles: Bundle[]): Promise<string> {
  const prompt = `Analise o estoque de perfis Gerdau: ${bundles.length} itens. 
  Resuma em 10 palavras focando em peso total ou fardos no pátio.`;

  try {
    const ai = getAIClient();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response.text || "Operação Gerdau ativa.";
  } catch (error) {
    return "Sistema de pátio conectado.";
  }
}

export async function identifyTagFromImage(base64Image: string): Promise<any> {
  const ai = getAIClient();
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: [
        {
          inlineData: {
            mimeType: "image/jpeg",
            data: base64Image
          }
        },
        {
          text: `Você é um leitor especializado em etiquetas amarelas da GERDAU. 
          Extraia com precisão:
          1. ID do Fardo: Geralmente um número longo com traços (ex: 2015708832-1-5).
          2. Perfil (Material): Ex: W410X75 ou PERFIL I.
          3. Peso: O valor em KG (ex: 4500).
          4. Comprimento: Valor em metros (ex: 12.00m).
          5. Normas: Ex: ASTM A572 ou NBR7007.
          Retorne apenas JSON.`
        }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            material: { type: Type.STRING },
            weight: { type: Type.NUMBER },
            length: { type: Type.STRING },
            standard: { type: Type.STRING },
            found: { type: Type.BOOLEAN }
          },
          required: ["found"]
        }
      }
    });

    const result = JSON.parse(response.text || '{}');
    if (result.found && (result.id || result.material)) return result;
    return null;
  } catch (e) {
    console.error("Erro leitura Gerdau:", e);
    return null;
  }
}
