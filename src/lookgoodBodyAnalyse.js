const LOOKSGOOD_DB = require("./db");
const { createBodyPromptForGemini } = require("./bodyPrompt");
const { DateTime } = require("luxon");
const { getAnalyseCompletedMessage } = require("./notification/messages");
const { sendNotification } = require("./notification/sendNotificaiton");
const genaiModule = require("@google/genai");
const GoogleGenAI = genaiModule.GoogleGenAI;

const getImagesByRequestId = (requestId) =>
  LOOKSGOOD_DB("requests")
    .where("requests.id", requestId)
    .join("images", "requests.channel", "=", "images.channel");

const getLastCompletedBodyRequestByUser = (userId) =>
  LOOKSGOOD_DB("requests")
    .where("user", userId)
    .where("type", "body")
    .where("status", "completed")
    .orderBy("created_at", "desc");

const getBodyAnalysisByRequestId = (requestId) =>
  LOOKSGOOD_DB("body_analysis").where("request", requestId);

const getProfileById = (id) => LOOKSGOOD_DB("profile").where("user", id);
const updateRequest = (id, data) =>
  LOOKSGOOD_DB("requests").where("id", id).update(data);

const insertBodyAnalysis = (data) => LOOKSGOOD_DB("body_analysis").insert(data);
const insertTasks = (data) => LOOKSGOOD_DB("tasks").insert(data);

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const analyseWithGemini = async (prompt) => {
  try {
    console.log("Body data send to Gemini");
    const modelAdi = "gemini-2.5-flash";

    const result = await ai.models.generateContent({
      model: modelAdi,
      contents: prompt,
    });

    if (result?.candidates[0]?.content) {
      const parts = result.candidates[0].content.parts;

      for (let i = 0; i < parts.length; i++) {
        let content = parts[i].text;
        content = content.replaceAll("json", "");
        content = content.replaceAll("```", "");
        content = content.replaceAll("\n", "");
        const json = JSON.parse(content);
        return json;
      }
    }
  } catch (e) {
    console.log(e);
    return null;
  }
};

const analyseBodyRequest = async (request) => {
  const requestId = request.id;
  const userId = request.user;
  const images = await getImagesByRequestId(requestId);
  const groupedImages = {};
  images.forEach((image) => {
    if (!groupedImages[image.channel]) {
      groupedImages[image.channel] = [];
    }
    groupedImages[image.channel].push(image);
  });
  const usedImages = groupedImages[request.channel];

  const frontImage = usedImages.find((image) => image.type === "body_front");
  const sideImage = usedImages.find((image) => image.type === "body_left");
  const backImage = usedImages.find((image) => image.type === "body_back");
  const user = await getProfileById(request.user);

  if (!frontImage || !sideImage || !backImage || !user?.[0]) {
    await updateRequest(requestId, {
      status: "error",
      updated_at: getCurrentUTCDate(),
    });
    return;
  }

  const userRequests = await getLastCompletedBodyRequestByUser(userId);
  const lastRequest = userRequests[0];
  let lastAnalyse = null;

  if (lastRequest) {
    const lastAnalyses = await getBodyAnalysisByRequestId(lastRequest.id);
    lastAnalyse = lastAnalyses[0] ? JSON.stringify(lastAnalyses[0]) : null;
  }

  const prompt = createBodyPromptForGemini(
    user[0].gender,
    user[0].age,
    frontImage.image,
    sideImage.image,
    backImage.image,
    request.locale,
    lastAnalyse
  );

  try {
    const gptResult = await analyseWithGemini(prompt);
    if (!gptResult) {
      throw new Error("Body analysis failed");
    }

    const savedAnalysis = {
      request: request.id,
      created_at: getCurrentUTCDate(),
      comment: gptResult.comment || "",
    };

    Object.keys(BODY_GPT_RES_DB_MAP_SCORES).forEach((key) => {
      if (gptResult.scores[key] !== undefined) {
        savedAnalysis[BODY_GPT_RES_DB_MAP_SCORES[key]] = gptResult.scores[key];
      }
    });
    Object.keys(BODY_GPT_RES_DB_MAP_CATEGORICAL_FEATURES).forEach((key) => {
      if (gptResult.categorical_features[key] !== undefined) {
        savedAnalysis[BODY_GPT_RES_DB_MAP_CATEGORICAL_FEATURES[key]] =
          gptResult.categorical_features[key];
      }
    });

    await insertBodyAnalysis(savedAnalysis);
    const tasks = gptResult.tasks || [];
    const nowDate = DateTime.now().toUTC();

    const taskInserts = tasks.map((task) => ({
      request_id: request.id,
      title: task.title,
      description: task.description,
      category: task.category,
      priority: task.priority,
      duration: task.estimated_duration_min,
      affects_scores: task.affects_scores.join(","),
      created_at: nowDate.toSQL({ includeOffset: false }),
      ends_at: nowDate.plus({ weeks: 1 }).toSQL({ includeOffset: false }),
    }));
    if (taskInserts.length > 0) {
      await insertTasks(taskInserts);
    }
    await updateRequest(requestId, {
      status: "completed",
      updated_at: getCurrentUTCDate(),
    });

    try {
      const { headings, content } = getAnalyseCompletedMessage();
      await sendNotification(headings, content, [request.user]);
    } catch (e) {
      console.log(e);
    }
  } catch (e) {
    console.log(e);
    await updateRequest(requestId, {
      status: "error",
      updated_at: getCurrentUTCDate(),
    });
  }
};

const getCurrentUTCDate = () => {
  const now = DateTime.now().toUTC();
  return now.toSQL({ includeOffset: false });
};

const BODY_GPT_RES_DB_MAP_SCORES = {
  Overall: "overall",
  Potential: "potential",
  Posture: "posture",
  Proportion: "proportion",
  "V-Taper": "v_taper",
  Definition: "definition",
  "Hourglass Balance": "hourglass_balance",
  "Glute Shape": "glute_shape",
  "Bust Shape": "bust_shape",
};

const BODY_GPT_RES_DB_MAP_CATEGORICAL_FEATURES = {
  "Body Type": "body_type",
  "Shoulder Type": "shoulder_type",
  "Waist Type": "waist_type",
  "Chest Shape": "chest_shape",
  "Hip Type": "hip_type",
  "Posture Type": "posture_type",
};

module.exports = {
  analyseBodyRequest,
};
