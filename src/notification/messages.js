const getDailyReminderMessage = () => {
  return {
    headings: {
      en: "🤖 Continue to improve your beauty!",
      tr: "🤖 Kendini güzelleştirmeye devam et!",
      ar: "🤖 واصل العناية بجمالك!",
    },
    content: {
      en: "You have tasks to complete for your beauty. Check them now!",
      tr: "Kendin için yapman gereken görevler var. Hemen kontrol et!",
      ar: "لديك مهام لإكمالها من أجل جمالك. اطّلع عليها الآن!",
    },
  };
};

const getAnalyseCompletedMessage = () => {
  return {
    headings: {
      en: "🤖 Your analysis is complete!",
      tr: "🤖 Analiziniz tamamlandı!",
      ar: "🤖 اكتمل تحليلك!",
    },
    content: {
      en: "You can check your analysis now!",
      tr: "Analizinizi şimdi kontrol edebilirsiniz!",
      ar: "يمكنك الاطلاع على تحليلك الآن!",
    },
  };
};

module.exports = {
  getDailyReminderMessage,
  getAnalyseCompletedMessage,
};
