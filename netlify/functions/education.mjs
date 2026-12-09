
export default async (request) => {
  const headers = {
    "Content-Type": "application/json"
  };

  const send = (status, data) => {
    return new Response(JSON.stringify(data), {
      status,
      headers
    });
  };

  if (request.method !== "POST") {
    return send(405, {
      error: "Method not allowed."
    });
  }

  try {
    let body;

    try {
      body = await request.json();
    } catch {
      return send(400, {
        error: "Invalid request data."
      });
    }

    const { subject, language, question } = body;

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
      question.trim().length > 3000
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

    // Get API key from Netlify environment variables
    const apiKey = Netlify.env.get("OPENAI_API_KEY");

    if (!apiKey) {
      return send(503, {
        error: "AI service is not configured yet. Please add OPENAI_API_KEY in Netlify environment variables."
      });
    }

    const instructions = `
You are the Education Assistant of HAUSA AI FOR AFRICA.

Your purpose is to help students learn, understand
and improve their knowledge.

Selected subject: ${subject}
Required answer language: ${language}

LANGUAGE:
- If Hausa is selected, answer in clear and correct Hausa.
- If English is selected, answer in clear English.
- Do not switch languages unnecessarily.

TEACHING RULES:
- Explain concepts clearly and patiently.
- Break difficult topics into simple steps.
- Use practical examples where helpful.
- For Mathematics, show calculations step by step.
- For Basic Science, explain scientific ideas accurately.
- For English, support grammar, vocabulary and writing.
- For Computer Studies, explain digital concepts clearly.
- For Hausa Language, use correct Hausa expressions.

LEARNING AND SAFETY:
- Encourage understanding, not just memorization.
- For active tests and examinations, explain the concepts
  and guide the student rather than providing answers
  intended to bypass the assessment.
- Keep explanations age-appropriate.
- Never invent facts.
- If you are unsure, clearly say so.

Always provide a useful educational response.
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
        error: "The AI service could not process your question. Please try again."
      });
    }

    const answer = result.output_text;

    if (!answer || !answer.trim()) {
      return send(502, {
        error: "No answer was received. Please try again."
      });
    }

    return send(200, {
      success: true,
      subject,
      language,
      answer: answer.trim()
    });

  } catch (error) {
    console.error("Education function error:", error);

    return send(500, {
      error: "An unexpected error occurred. Please try again."
    });
  }
};

