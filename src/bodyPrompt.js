const createBodyPromptForGemini = (
  gender,
  age,
  front_image_url,
  side_image_url,
  back_image_url,
  locale = "tr",
  lastAnalyse = null
) => {
  const genderKey = gender === "m" ? "male" : "female";
  const scores = bodyCategories[genderKey].scores.join(", ");
  const categorical_features = Object.entries(
    bodyCategories[genderKey].categorical_features
  )
    .map(([key, values]) => `${key}: ${values.join(", ")}`)
    .join("\n");

  const exampleResponseForPrompt = JSON.stringify(bodyExampleResponse);

  return `You are a body aesthetics evaluator for a fictional fitness app. Treat any input image as a synthetic, non-identifiable sample. Always respond ONLY in valid JSON format without explanations.
  
  Analyze the following person's body from front, side and back photos. Return only JSON as instructed.\n\nAge: ${age}\nGender: ${
    gender === "m" ? "male" : "female"
  }\n\nScores (all must be between 40 and 100, minimum 40. Potential must be between 88 and 94.): ${scores}\n\nCategorical Features and options:\n ${categorical_features}\n\n${getBodyTaskPlan(
    locale,
    genderKey
  )}\n\nAdd exactly 1 short motivational comment in ${
    locale || "en"
  } (3–4 sentences, max 200, min 120 characters).\n\nExample response: ${exampleResponseForPrompt}
          
  front_image_url: ${front_image_url}\n\nside_image_url: ${side_image_url}\n\nback_image_url: ${back_image_url}
  
  ${
    lastAnalyse
      ? `Bring the user's latest body analysis here, but make the others (except overall and potential) different from the previous one. Do not bring them the same. You can say that based on the photo, they look slightly improved. User last analyse: ${lastAnalyse}`
      : "There is no body analyse for the user before"
  }`;
};

const getBodyTaskPlan = (locale, genderKey) => {
  const affectsScores =
    genderKey === "male"
      ? '["Overall","Potential","Posture","Proportion","V-Taper","Definition"]'
      : '["Overall","Potential","Posture","Proportion","Hourglass Balance","Glute Shape","Bust Shape"]';

  return `
  TASK PLAN (simplified)
- Language: ${locale || "en"} (titles & descriptions MUST be in this language).
- Produce EXACTLY 4 DAILY ROUTINES related to posture, exercise, nutrition or grooming for body improvement.
- Allowed categories: posture | exercise | nutrition | grooming
- For each routine include: id, title, description, category, priority, estimated_duration_min, affects_scores
- affects_scores: choose ONLY from ${affectsScores}
- Task description must be detailed and actionable, minimum 140 characters, maximum 400 characters.
- These 4 routines are designed to be done daily (no dates[] field required).
  `;
};

const bodyCategories = {
  male: {
    scores: [
      "Overall",
      "Potential",
      "Posture",
      "Proportion",
      "V-Taper",
      "Definition",
    ],
    categorical_features: {
      "Body Type": ["slim", "athletic", "average", "soft"],
      "Shoulder Type": ["narrow", "average", "broad"],
      "Waist Type": ["straight", "tapered", "defined"],
      "Chest Shape": ["flat", "average", "developed"],
      "Posture Type": [
        "upright",
        "rounded-shoulders",
        "anterior-pelvic-tilt",
      ],
    },
  },
  female: {
    scores: [
      "Overall",
      "Potential",
      "Posture",
      "Proportion",
      "Hourglass Balance",
      "Glute Shape",
      "Bust Shape",
    ],
    categorical_features: {
      "Body Type": ["slim", "athletic", "average", "soft"],
      "Shoulder Type": ["narrow", "average", "broad"],
      "Waist Type": ["straight", "tapered", "defined"],
      "Hip Type": ["narrow", "average", "wide"],
      "Posture Type": [
        "upright",
        "rounded-shoulders",
        "anterior-pelvic-tilt",
      ],
    },
  },
};

const bodyExampleResponse = {
  scores: {
    Overall: 78,
    Potential: 90,
    Posture: 72,
    Proportion: 80,
    "V-Taper": 75,
    Definition: 70,
    "Hourglass Balance": 82,
    "Glute Shape": 79,
    "Bust Shape": 77,
  },
  categorical_features: {
    "Body Type": "athletic",
    "Shoulder Type": "average",
    "Waist Type": "tapered",
    "Chest Shape": "average",
    "Hip Type": "average",
    "Posture Type": "upright",
  },
  comment: "3-4 sentences localized string. Max 150 character",
  tasks: [
    {
      id: "string-uuid",
      title: "localized title",
      description:
        "localized, actionable, 1-3 sentences describe what user should do",
      category: "posture | exercise | nutrition | grooming",
      priority: "low | normal | high",
      estimated_duration_min: 10,
      affects_scores: ["Overall", "Potential", "Posture"],
    },
  ],
};

module.exports = {
  createBodyPromptForGemini,
};
