// 28 rotating body-state prompt strings covering: hunger, tension, breath, warmth

export const PROMPTS = [
  // hunger domain (0–6)
  "Put your hand on your stomach. What do you notice about hunger or fullness right now?",
  "Before your next bite or sip, pause. How hungry does your body feel on a scale from empty to full?",
  "Think about the last meal you had. Did you notice when you were satisfied, or did you eat past that point?",
  "Close your eyes for a moment. Is there any sensation of hunger, emptiness, or heaviness in your belly?",
  "When did you last drink water today? Notice any dryness, thirst, or nothing at all.",
  "Scan from your throat down to your stomach. What signals is your body sending about nourishment right now?",
  "After today's caregiving, does your appetite feel normal, suppressed, or heightened compared to usual?",

  // tension domain (7–13)
  "Where is tension living in your body right now? Describe it as if to a friend.",
  "Notice your shoulders. Are they raised, rounded, or relaxed? Can you let them drop just a little?",
  "Clench your jaw briefly, then release it. How much tension was already there before you clenched?",
  "Run a slow scan from the top of your head to your feet. Where do you notice the most tightness or holding?",
  "Think about the hardest moment of caregiving today. Where does that moment land in your body?",
  "Place both hands flat on your thighs. Do you feel any trembling, steadiness, or fatigue in your hands?",
  "Notice your lower back and hips. Is there a dull ache, sharpness, numbness, or ease?",

  // breath domain (14–20)
  "Take one slow breath now. Did your exhale feel longer or shorter than your inhale?",
  "Without changing anything, notice how you are breathing. Is it shallow, deep, fast, or slow?",
  "Put one hand on your chest and one on your belly. Which hand moves more when you breathe?",
  "Notice whether you have been sighing or yawning more than usual today. What do you make of that?",
  "After a full exhale, pause for two seconds before inhaling again. What do you notice in that pause?",
  "Breathe in for four counts and out for six counts. How does your body feel after three cycles?",
  "When you think about tomorrow's responsibilities, what happens to your breathing?",

  // warmth domain (21–27)
  "Are your hands warm or cool right now? What about your feet?",
  "Notice any areas of your body that feel noticeably warm or flushed compared to the rest.",
  "Do you feel a general sense of warmth and ease, or something more like chill or contraction?",
  "Think about a moment of connection today — a smile, a touch, a kind word. Where do you feel that in your body?",
  "Is there any tingling, buzzing, or aliveness somewhere in your body right now?",
  "Notice the temperature of the air touching your face or arms. Does it feel soothing, harsh, or neutral?",
  "After a full caregiving day, does your body feel warm and settled, or cool and depleted?",
]

/**
 * Returns the prompt for a given date, cycling through all 28 prompts.
 * @param {Date} date
 * @returns {{ promptId: string, text: string }}
 */
export function getPrompt(date) {
  const idx = date.getDate() % 28
  return { promptId: String(idx), text: PROMPTS[idx] }
}
