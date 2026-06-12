const { OpenAI } = require('openai');

let openaiInstance = null;
let isMockAI = true;

const apiKey = process.env.OPENAI_API_KEY;

if (apiKey && apiKey !== 'your_openai_api_key_here' && apiKey.trim() !== '') {
  try {
    openaiInstance = new OpenAI({
      apiKey: apiKey,
    });
    isMockAI = false;
    console.log('OpenAI SDK initiated successfully.');
  } catch (error) {
    console.error('Failed to initiate OpenAI, defaulting to Mock AI mode:', error.message);
  }
} else {
  console.log('OpenAI API Key not provided or using placeholder. Running in Mock AI Mode.');
}

module.exports = {
  openaiInstance,
  isMockAI
};
