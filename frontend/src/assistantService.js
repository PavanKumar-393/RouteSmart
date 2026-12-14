const API_URL = "http://127.0.0.1:8000/api/ai-assistant/";

export async function askAssistant(message, routes) {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message,
      routes,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || "Unable to get an AI response."
    );
  }

  return data.answer;
}