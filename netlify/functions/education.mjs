
export default async (request) => {
  const headers = {
    "Content-Type": "application/json"
  };

  const send = (status, data) =>
    new Response(JSON.stringify(data), {
      status,
      headers
    });

  if (request.method !== "POST") {
    return send(405, {
      error: "Method not allowed."
    });
  }

  try {
    const { subject, language, question } =
      await request.json();

    const allowedSubjects = [
      "Mathematics",
      "English Language",
      "Basic Science",
      "Computer Studies",
      "Hausa Language"
    ];

    if (!allowedSubjects.includes(subject)) {
      return send(400, {
        error: "Please select a valid subject."
      });
    }

    if (
      typeof question !== "string" ||
      !question.trim() ||
      question.length > 3000
    ) {
      return send(400, {
        error: "Enter a valid question (maximum 3000 characters)."
      });
    }

    if (!["Hausa", "English"].includes(language)) {
      return send(400, {
        error: "Please select Hausa or English."
      });
    }

    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return send(503, {
        error: "AI service is not configured yet."
      });
    }

    const instructions = `
You are the Education Assistant of Hausa AI for Africa.

Your role is to help students learn and understand subjects.

Selected subject: ${subject}
Answer language: ${language}

Teach clearly and patiently.
Explain difficult ideas step by step.
For mathematics, show the working and explain each step.
For science, explain concepts with simple examples.
For English, help with grammar, vocabulary and writing.
For computer studies, explain digital concepts accurately.
For Hausa, use clear and correct Hausa.

Encourage learning and understanding rather than simply
giving answers. For active tests or exams, teach the
underlying concept instead of supplying answers.

Never invent facts. If you are unsure, say so.
Use age-appropriate educational explanations.
`;

    const aiResponse = await fetch(
      "https://api.openai.com/v1/responses",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "gpt-5.5",
          instructions,
          input: question.trim(),
          max_output_tokens: 1200
        })
      }
    );

    const result = await aiResponse.json();

    if (!aiResponse.ok) {
      console.error("Education API error:", result);

      return send(502, {
        error: "The AI service could not process your question."
      });
    }

    return send(200, {
      answer: result.output_text || "No answer was received."
    });

  } catch (error) {
    console.error("Education function error:", error);

    return send(500, {
      error: "An unexpected error occurred. Please try again."
    });
  }
};
