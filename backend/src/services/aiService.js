const { openaiInstance, isMockAI } = require('../config/openai');

/**
 * AI Chatbot for Customer Support
 */
const getChatbotResponse = async (message, userContext = {}) => {
  const contextPrompt = `You are a helpful assistant for "SmartDine", a premium smart restaurant booking and pre-ordering platform. 
User context: Name: ${userContext.name || 'Guest'}, Role: ${userContext.role || 'customer'}. 
Current Time: ${new Date().toLocaleTimeString()} on ${new Date().toLocaleDateString()}.`;

  if (isMockAI || !openaiInstance) {
    // Elegant mock chatbot system with rich pattern matching
    const msg = message.toLowerCase();
    let response = "";

    if (msg.includes('book') || msg.includes('reserve') || msg.includes('table')) {
      response = `Hi ${userContext.name || 'there'}! You can reserve a table by browsing our restaurants on the home page, selecting your preferred venue, choosing a date/timeslot, selecting a table size, and proceeding to checkout. You can also pre-order food items directly to your table!`;
    } else if (msg.includes('menu') || msg.includes('food') || msg.includes('dish') || msg.includes('eat')) {
      response = "Our partner restaurants offer a diverse selection of Veg, Non-Veg, Vegan, and Gluten-Free menus. You can view the complete menu on each restaurant's details page and pre-order dishes to save waiting time upon arrival.";
    } else if (msg.includes('recommend') || msg.includes('suggest') || msg.includes('best')) {
      response = "Based on popular trends, I highly recommend checking out 'The Grand Bistro' for Italian cuisine, or 'Spicy Symphony' for Asian Fusion. If you share your dietary preferences (e.g. Veg, Vegan, Gluten-Free), I can narrow down specific dishes!";
    } else if (msg.includes('payment') || msg.includes('refund') || msg.includes('pay') || msg.includes('razorpay')) {
      response = "We process secure payments via Razorpay. We accept credit/debit cards, UPI, net banking, and digital wallets. Refund requests for cancelled bookings are credited back to the source account within 5-7 business days.";
    } else if (msg.includes('hi') || msg.includes('hello') || msg.includes('hey')) {
      response = `Hello ${userContext.name || ''}! Welcome to SmartDine support. How can I help you book tables, pre-order meals, or explore restaurants today?`;
    } else {
      response = "I'm your SmartDine Assistant. I can help you search restaurants, check peak crowd hours, suggest customized menus, track your pre-orders, or manage bookings. What can I do for you today?";
    }

    return response;
  }

  try {
    const chatCompletion = await openaiInstance.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        { role: "system", content: contextPrompt },
        { role: "user", content: message }
      ],
      max_tokens: 250,
      temperature: 0.7,
    });
    return chatCompletion.choices[0].message.content;
  } catch (error) {
    console.error('OpenAI Chat Completion Error:', error.message);
    return "I'm currently running in standby mode. I can help you with bookings, table selections, and menu queries. How can I assist you today?";
  }
};

/**
 * AI Personalized Dish Suggestions based on user preferences and booking context
 */
const getDishRecommendations = async (preferences, restaurantMenu) => {
  const dietary = preferences?.dietary || 'None';
  const cuisines = preferences?.favoriteCuisines || [];

  if (isMockAI || !openaiInstance) {
    // Intelligent rule-based filtering
    let list = [...restaurantMenu];
    if (dietary !== 'None') {
      list = list.filter(item => {
        if (dietary === 'Veg') return item.isVeg === true;
        if (dietary === 'Non-Veg') return item.isVeg === false;
        // Simple string matches for other diets
        return item.category.toLowerCase().includes(dietary.toLowerCase()) || 
               item.name.toLowerCase().includes(dietary.toLowerCase()) ||
               (item.aiTags && item.aiTags.some(t => t.toLowerCase() === dietary.toLowerCase()));
      });
    }

    // Rank by matching cuisines or rating/popularity
    const suggestions = list.slice(0, 3).map(item => ({
      _id: item._id,
      name: item.name,
      price: item.price,
      image: item.image,
      category: item.category,
      isVeg: item.isVeg,
      isSpicy: item.isSpicy,
      reason: `Matches your ${dietary !== 'None' ? dietary + ' diet' : 'profile'} preference and is highly rated!`
    }));

    return suggestions;
  }

  try {
    const menuSummary = restaurantMenu.map(m => ({ id: m._id, name: m.name, price: m.price, category: m.category, isVeg: m.isVeg, tags: m.aiTags })).slice(0, 15);
    const prompt = `Recommend exactly 3 dishes from the menu below based on User Preferences: Dietary: ${dietary}, Favorite Cuisines: ${cuisines.join(', ')}.
Menu Items: ${JSON.stringify(menuSummary)}
Return ONLY a valid JSON array of objects, each containing: "id", "reason" (a short, attractive sentence explaining why it fits the user's preference). No markdown formatting or explanation outside the JSON.`;

    const completion = await openaiInstance.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.5,
    });

    const content = completion.choices[0].message.content.trim();
    // Parse the JSON array
    const cleaned = content.replace(/^```json|```$/g, '').trim();
    const recommendations = JSON.parse(cleaned);

    return recommendations.map(rec => {
      const match = restaurantMenu.find(m => m._id.toString() === rec.id);
      if (match) {
        return {
          _id: match._id,
          name: match.name,
          price: match.price,
          image: match.image,
          category: match.category,
          isVeg: match.isVeg,
          isSpicy: match.isSpicy,
          reason: rec.reason
        };
      }
      return null;
    }).filter(Boolean);
  } catch (error) {
    console.error('OpenAI Dish Recommendation Error:', error.message);
    // Fallback to basic rule-based logic
    return restaurantMenu.slice(0, 3).map(item => ({
      _id: item._id,
      name: item.name,
      price: item.price,
      image: item.image,
      category: item.category,
      isVeg: item.isVeg,
      isSpicy: item.isSpicy,
      reason: "Popular chef special recommended for you."
    }));
  }
};

/**
 * AI Restaurant Suggestions based on user history or location searches
 */
const getRestaurantRecommendations = async (userPreferences, restaurants) => {
  // Recommend restaurants matching favorite cuisines
  const favorites = userPreferences?.favoriteCuisines || [];
  if (restaurants.length === 0) return [];

  let suggestions = [];
  if (favorites.length > 0) {
    suggestions = restaurants.filter(r => 
      r.cuisine.some(c => favorites.some(fav => fav.toLowerCase() === c.toLowerCase()))
    );
  }

  // Fallback or fill to make up at least 2 recommendations
  if (suggestions.length < 2) {
    const rem = restaurants.filter(r => !suggestions.some(s => s._id.toString() === r._id.toString()));
    suggestions = [...suggestions, ...rem];
  }

  return suggestions.slice(0, 3).map((r, index) => ({
    ...r.toObject(),
    aiRecommendationReason: index === 0 ? "Top match based on your culinary history." : "Highly popular restaurant in your area."
  }));
};

/**
 * AI Crowd Prediction Feature & Reservation Optimizer
 */
const predictCrowdAndBestTimes = async (bookingsForDate, businessHours = { open: '09:00', close: '22:00' }) => {
  // Analyze bookings density to predict hourly occupancy
  const openHour = parseInt(businessHours.open.split(':')[0]);
  const closeHour = parseInt(businessHours.close.split(':')[0]);
  
  // Initialize hourly load map
  const hourlyOccupancy = {};
  for (let h = openHour; h < closeHour; h++) {
    hourlyOccupancy[h] = 10 + Math.floor(Math.random() * 20); // base occupancy percentage
  }

  // Factor in actual bookings on this date
  bookingsForDate.forEach(b => {
    if (b.timeSlot) {
      const hour = parseInt(b.timeSlot.split(':')[0]);
      if (hourlyOccupancy[hour] !== undefined) {
        hourlyOccupancy[hour] += 15; // increment density per booking
        if (hourlyOccupancy[hour] > 100) hourlyOccupancy[hour] = 100;
      }
    }
  });

  // Calculate best slots (least occupied hours between standard dining windows)
  // Standard dinner: 19:00-21:00 (usually peak)
  // Standard lunch: 12:00-14:00 (usually peak)
  const recommendations = [];
  const hoursSortedByOccupancy = Object.keys(hourlyOccupancy)
    .map(h => ({ hour: parseInt(h), occupancy: hourlyOccupancy[h] }))
    .sort((a, b) => a.occupancy - b.occupancy);

  // Take the 3 lowest-occupied hours within typical dining ranges (11:00 - 22:00)
  const bestReservationTimes = hoursSortedByOccupancy
    .filter(o => o.hour >= 11 && o.hour <= 22)
    .slice(0, 3)
    .map(o => {
      const formattedTime = `${o.hour.toString().padStart(2, '0')}:00`;
      let densityText = "Low Crowd";
      if (o.occupancy > 70) densityText = "Peak Crowd";
      else if (o.occupancy > 40) densityText = "Moderate Crowd";

      return {
        time: formattedTime,
        occupancyRate: o.occupancy,
        status: densityText,
        suggestion: `Highly recommended time with around ${o.occupancy}% occupancy.`
      };
    });

  // Sort back chronologically for UI display
  bestReservationTimes.sort((a, b) => a.time.localeCompare(b.time));

  // Determine global peak hours
  const peakHours = Object.keys(hourlyOccupancy)
    .filter(h => hourlyOccupancy[h] > 65)
    .map(h => `${h.toString().padStart(2, '0')}:00`);

  return {
    hourlyOccupancy,
    peakHours: peakHours.length > 0 ? peakHours : ["13:00", "20:00"],
    bestReservationTimes
  };
};

module.exports = {
  getChatbotResponse,
  getDishRecommendations,
  getRestaurantRecommendations,
  predictCrowdAndBestTimes
};
