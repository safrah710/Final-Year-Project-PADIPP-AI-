import fetch from "node-fetch";

export const generateAI = async ({ topic, difficulty, count }) => {
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: "Return only JSON MCQs" },
        {
          role: "user",
          content: `Generate ${count} ${difficulty} MCQs on ${topic}`
        }
      ]
    })
  });

  const data = await res.json();
  let text = data.choices[0].message.content;

  text = text.replace(/```json/g, "").replace(/```/g, "");

  return JSON.parse(text);
};

export default generateAI;