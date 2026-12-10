
export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors });
    }

    if (request.method === "GET") {
      return Response.json({
        name: "NeilTzy AI",
        status: "online"
      }, { headers: cors });
    }

    if (request.method !== "POST") {
      return Response.json(
        { error: "Method not allowed" },
        { status: 405, headers: cors }
      );
    }

    try {
      const body = await request.json();
      const message = body.message;

      if (!message || typeof message !== "string") {
        return Response.json(
          { error: "Message is required" },
          { status: 400, headers: cors }
        );
      }

      const result = await env.AI.run(
        "@cf/google/gemma-4-26b-a4b-it",
        {
          messages: [
            {
              role: "system",
              content: "You are NeilTzy AI, a helpful, intelligent and friendly personal AI assistant. Respond naturally and use Indonesian when the user speaks Indonesian."
            },
            {
              role: "user",
              content: message
            }
          ]
        }
      );

      return Response.json({
        name: "NeilTzy AI",
        reply: result.response
      }, { headers: cors });

    } catch (error) {
      return Response.json({
        error: "AI processing failed",
        details: error.message
      }, {
        status: 500,
        headers: cors
      });
    }
  }
};
