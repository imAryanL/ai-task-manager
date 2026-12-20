// extract-tasks (step 4c)
// This function runs on Supabase's servers. The app sends it some pasted text.
// It checks the user is signed in, checks the request, asks Claude to pull out
// the tasks, cleans the tasks, and sends the list back.
// The API key stays here on the server, it is never inside the app.

import Anthropic from "npm:@anthropic-ai/sdk@1.17.0";
import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import { cleanTasks } from "./validate-tasks.ts";

// the longest text I will accept
const MAX_TEXT_LENGTH = 2000;

// the rules I give Claude
const INSTRUCTIONS = `You turn messy text into a list of tasks.
- Find every task in the text.
- Use today's date and the timezone to turn words like "tomorrow" or "Friday" into real dates in the format YYYY-MM-DD.
- priority is low, medium or high. If the text says a task is the highest priority or urgent, use high. If no priority is mentioned, use medium.
- description is a short extra detail from the text, or an empty string if there is none.
- deadline is null if no date is mentioned.
- Do not invent tasks or details.`;

// the shape I want the answer in: a list of tasks
// layer 1: the whole answer, an object with one field called tasks
const TASKS_SCHEMA = {
  type: "object",
  properties: {
    // layer 2: tasks is a list
    tasks: {
      type: "array",
      // layer 3: each item in the list is one task
      items: {
        type: "object",
        // the four fields every task has
        properties: {
          title: { type: "string" },
          description: { type: "string" },
          // only these three words are allowed
          priority: { type: "string", enum: ["low", "medium", "high"] },
          // a date as text, or null when there is no deadline
          deadline: { type: ["string", "null"] },
        },
        // every field must be filled in, and no extra fields
        required: ["title", "description", "priority", "deadline"],
        additionalProperties: false,
      },
    },
  },
  // same rules for the whole answer
  required: ["tasks"],
  additionalProperties: false,
};

// builds a JSON reply with a status code
function jsonResponse(data: object, status: number) {
  return new Response(JSON.stringify(data), {
    status: status,
    headers: { "Content-Type": "application/json" },
  });
}

// runs every time the app calls this function
Deno.serve(async (req) => {
  // the public keys can get past Supabase's own check, so I check the user myself
  // step 1: get the login token from the request
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return jsonResponse({ error: "Please sign in" }, 401);
  }
  const token = authHeader.replace("Bearer ", "");

  // step 2: connect to Supabase with the public key that Supabase gives this function
  const publishableKeys = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") ?? "{}");
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    publishableKeys["default"] ?? Deno.env.get("SUPABASE_ANON_KEY") ?? "",
  );

  // step 3: ask Supabase which user this token belongs to
  // a public key belongs to no user, so it fails here
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) {
    return jsonResponse({ error: "Please sign in" }, 401);
  }

  // read the body, the app sends { text, today, timezone }
  let body;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: "Request body must be JSON" }, 400);
  }

  const text = body.text;
  const today = body.today;
  const timezone = body.timezone;

  // check 1: text must be there and not empty
  if (typeof text !== "string" || text.trim() === "") {
    return jsonResponse({ error: "Please enter some text" }, 400);
  }

  // check 2: text must not be too long
  if (text.length > MAX_TEXT_LENGTH) {
    return jsonResponse(
      { error: "Text is too long, the max is " + MAX_TEXT_LENGTH + " characters" },
      400,
    );
  }

  // check 3: I need today's date and timezone so "tomorrow" works
  if (!today || !timezone) {
    return jsonResponse({ error: "today and timezone are required" }, 400);
  }

  // get the API key from the secret I set in Supabase
  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");

  // if the secret is missing, stop here with a clear error
  if (!apiKey) {
    console.error("ANTHROPIC_API_KEY is not set");
    return jsonResponse({ error: "AI is not set up" }, 500);
  }

  // connect to Claude with the key
  const client = new Anthropic({ apiKey: apiKey });

  // the message I send, the date info plus the user's text
  const userMessage =
    "Today is " + today + ". Timezone: " + timezone + ".\n\nText:\n" + text;

  // ask Claude, low effort is enough for this simple job
  // if the call fails, I catch it so the function does not crash
  let response;
  try {
    response = await client.messages.create({
      model: "claude-haiku-5-5",
      max_tokens: 4000,
      system: INSTRUCTIONS,
      messages: [{ role: "user", content: userMessage }],
      output_config: {
        effort: "low",
        format: { type: "json_schema", schema: TASKS_SCHEMA },
      },
    });
  } catch (error) {
    // log the real error for me, send the app a short safe message
    console.error("Claude call failed:", error);
    return jsonResponse(
      { error: "The AI service is unavailable, please try again" },
      502,
    );
  }

  // if Claude refused, the reply can not be used
  if (response.stop_reason === "refusal") {
    console.error("Claude refused the request");
    return jsonResponse({ error: "The AI couldn't read that text" }, 422);
  }

  // if the reply got cut off, it is only half an answer
  if (response.stop_reason === "max_tokens") {
    console.error("Claude reply was cut off");
    return jsonResponse(
      { error: "The AI couldn't finish, please try shorter text" },
      422,
    );
  }

  // find the text part of the reply
  let replyText = "";
  for (const block of response.content) {
    if (block.type === "text") {
      replyText = block.text;
    }
  }

  // turn the reply text into real data
  // if it is not valid JSON, JSON.parse crashes, so I catch it
  let result;
  try {
    result = JSON.parse(replyText);
  } catch {
    console.error("Claude reply was not valid JSON");
    return jsonResponse(
      { error: "The AI gave an answer I couldn't read, please try again" },
      502,
    );
  }

  // clean the tasks, unusable ones are dropped and small problems are fixed
  const cleanList = cleanTasks(result.tasks);

  // if nothing is left, tell the app
  if (cleanList.length === 0) {
    return jsonResponse({ error: "No tasks found in that text" }, 422);
  }

  // send the clean tasks back
  return jsonResponse({ tasks: cleanList }, 200);
});
