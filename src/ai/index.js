/**
 * AI façade for SimBot.
 * Implementation lives in `src/services/geminiService.js` (historical name; provider chain is Groq-first).
 * Access control / cooldowns: `src/services/geminiAccessService.js`.
 */
module.exports = {
  ...require("../services/geminiService"),
  ...require("../services/geminiAccessService")
};
