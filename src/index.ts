import { StringOutputParser } from "@langchain/core/output_parsers";
import { ChatGoogle } from "@langchain/google";

import "dotenv/config";
import express from "express";

const app = express();
const PORT = process.env.PORT || 3000;

// JSON রিকোয়েস্ট বডি পড়ার জন্য মিডলওয়্যার
app.use(express.json());

// ১. মডেল ইনিশিয়ালাইজ করুন
const model = new ChatGoogle({
  model: "gemini-3.5-flash-lite",
  temperature: 0.7,
});
const parser = new StringOutputParser();

// ২. চ্যাট করার জন্য POST API এন্ডপয়েন্ট
app.post("/api/chat", async (req, res) => {
  try {
    // console.log("Incoming request body:", req.body);
    const { prompt } = req.body;

    // ইউজার কোনো প্রশ্ন না পাঠালে এরর রিটার্ন করবে
    if (!prompt) {
      return res
        .status(400)
        .json({ error: "দয়া করে একটি প্রশ্ন (prompt) পাঠান।" });
    }

    const cleanPrompt = `${prompt}\n\n(নির্দেশনা: উত্তরটি কোনো Markdown চিহ্ন যেমন **, ### বা বুলেট সিম্বল ছাড়া সহজ ও পরিষ্কার সাধারণ টেক্সটে দাও।)`;

    // ১. সরাসরি model.invoke() কল করুন যাতে পুরো মেটাডেটা পাওয়া যায়
    const response = await model.invoke(cleanPrompt);

    // ২. response থেকে পরিষ্কার টেক্সট বের করতে parser ব্যবহার করুন
    const replyText = await parser.invoke(response);

    // ৩. টোকেন সংখ্যা বের করুন (usage_metadata থেকে)
    const tokenUsage = response.usage_metadata;
    // ৪. আউটপুট রেসপন্স হিসেবে পাঠান
    res.json({
      success: true,
      reply: {
        replyText,
        tokenUsage,
      },
    });
  } catch (error) {
    console.error("AI Error:", error);
    res.status(500).json({
      success: false,
      error: "সার্ভারে সমস্যা হয়েছে, আবার চেষ্টা করুন।",
    });
  }
});
app.get("/ask", async (req, res) => {
  try {
    const stream = await model.stream("tell me about bangladesh");
    for await (const chunk of stream) res.write(chunk.content);
    res.end();
  } catch (error) {
    console.error("AI Error:", error);
    res.status(500).json({
      success: false,
      error: "সার্ভারে সমস্যা হয়েছে, আবার চেষ্টা করুন।",
    });
  }
});

// সার্ভার চালু করুন
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
