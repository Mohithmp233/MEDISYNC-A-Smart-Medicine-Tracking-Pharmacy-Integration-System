import React, { useMemo, useState } from 'react';
import { Bot, Send, Sparkles, X, Maximize2, Minimize2 } from 'lucide-react';

type ChatMessage = {
  sender: 'user' | 'bot';
  text: string;
  timestamp: number;
};

type KnowledgeItem = {
  id: string;
  title: string;
  summary: string;
  medicines: string[];
  selfCare: string[];
  lifestyle: string[];
  doctorAdvice: string[];
  emergencySigns: string[];
  keywords: string[];
};

const KNOWLEDGE_BASE: KnowledgeItem[] = [
  {
    id: 'fever',
    title: 'Fever and Body Ache Relief',
    summary:
      'Most viral fevers settle within 3–5 days. Focus on rest, hydration, and keeping a log of temperature trends.',
    medicines: [
      'Paracetamol 500 mg every 6 hours (maximum 4 tablets in 24 hours).',
      'Avoid ibuprofen if you are pregnant, have gastric ulcers, kidney disease, or were asked to avoid NSAIDs.',
    ],
    selfCare: [
      'Drink 2–3 litres of water daily; add oral rehydration salts if sweating heavily.',
      'Use lukewarm sponge baths when temperature rises above 102 °F (38.9 °C).',
    ],
    lifestyle: [
      'Rest in a cool, well-ventilated room and wear light clothing.',
      'Plan light meals—soups, fruits, dal, rice—to keep energy up without stressing digestion.',
    ],
    doctorAdvice: [
      'See a doctor if fever lasts beyond 3 days, you have chronic illness, or cannot maintain hydration.',
      'Seek urgent advice if fever is associated with rash, breathlessness, or persistent vomiting.',
    ],
    emergencySigns: [
      'Confusion, seizures, or severe drowsiness.',
      'Chest pain, difficulty breathing, or temperature above 104 °F not responding to medicine.',
    ],
    keywords: ['fever', 'temperature', 'body ache', 'chills', 'viral', 'paracetamol'],
  },
  {
    id: 'cold-flu',
    title: 'Cold and Flu Support',
    summary:
      'Typical cold or flu symptoms improve within a week. Control congestion, soothe cough, and rest well.',
    medicines: [
      'Cetirizine 10 mg at night for blocked nose (causes drowsiness).',
      'Steam inhalation and saline nasal spray for easier breathing.',
      'Cough syrup with dextromethorphan or doctor-prescribed expectorant as needed.',
    ],
    selfCare: [
      'Gargle warm salt water twice a day and sip warm water with honey and lemon.',
      'Use a humidifier or inhale steam for 5–10 minutes to loosen phlegm.',
    ],
    lifestyle: [
      'Sleep 7–8 hours and avoid strenuous workouts until symptoms ease.',
      'Limit sugar-heavy snacks; include vitamin C-rich fruits and warm soups.',
    ],
    doctorAdvice: [
      'Consult a clinician if symptoms persist beyond 7 days or worsen after initial improvement.',
      'People with asthma, COPD, pregnancy, or elderly individuals should get early medical review.',
    ],
    emergencySigns: [
      'Shortness of breath, chest tightness, or oxygen saturation dropping below 94%.',
      'High fever with confusion, severe throat pain, or inability to swallow.',
    ],
    keywords: ['cold', 'flu', 'cough', 'sore throat', 'runny nose', 'congestion'],
  },
  {
    id: 'blood-pressure',
    title: 'High Blood Pressure (Hypertension)',
    summary:
      'Maintain steady blood pressure to protect heart, kidneys, and brain. Daily logs help tailor treatment.',
    medicines: [
      'Continue prescribed tablets such as amlodipine, losartan, or telmisartan at set times.',
      'Do not skip doses; if you miss one, take it when remembered unless it is almost time for the next.',
    ],
    selfCare: [
      'Measure BP twice daily—morning before tablets and evening at rest; sit with back supported and arm at heart level.',
      'Reduce salt intake under 4 grams/day and avoid packaged high-sodium snacks.',
    ],
    lifestyle: [
      'Walk briskly 30 minutes a day, 5 days a week and aim for weight management.',
      'Practice deep breathing or yoga to reduce stress hormones that spike BP.',
    ],
    doctorAdvice: [
      'Share readings with your doctor if systolic stays above 140 or diastolic above 90 on multiple days.',
      'Report ankle swelling, dizziness, or persistent headaches—doses may need adjustment.',
    ],
    emergencySigns: [
      'Severe headache, vision changes, or chest pain with very high readings (>180/120).',
      'Sudden weakness, slurred speech, or facial droop—possible stroke. Call emergency services.',
    ],
    keywords: ['blood pressure', 'hypertension', 'bp tablet', 'telmisartan', 'amlodipine'],
  },
  {
    id: 'diabetes',
    title: 'Type 2 Diabetes Management',
    summary:
      'Balanced meals, physical activity, and regular medicines keep blood sugar stable and prevent complications.',
    medicines: [
      'Take metformin, glimepiride, DPP-4 inhibitors, or insulin exactly as prescribed.',
      'If you miss an oral dose within 2 hours, take it; otherwise skip and log it—never double dose.',
    ],
    selfCare: [
      'Monitor fasting sugar and 2-hour post-meal levels. Keep a log for your diabetologist.',
      'Carry glucose tablets or sweets to manage hypoglycaemia symptoms (sweating, shaking, confusion).',
    ],
    lifestyle: [
      'Follow plate method meals—half vegetables, quarter whole grains, quarter lean protein.',
      'Exercise 150 minutes per week (walking, cycling, strength training).',
    ],
    doctorAdvice: [
      'Consult your doctor if fasting sugar stays above 180 mg/dL or if repeated lows occur.',
      'Annual eye, kidney, and foot checks are essential even when sugars seem controlled.',
    ],
    emergencySigns: [
      'Very high sugars (>300 mg/dL) with vomiting or abdominal pain—possible ketoacidosis.',
      'Unconsciousness or seizure from low sugar—seek emergency care immediately.',
    ],
    keywords: ['diabetes', 'sugar', 'metformin', 'insulin', 'blood glucose', 'feet care'],
  },
  {
    id: 'stomach',
    title: 'Acidity, Gas, or Loose Motion',
    summary:
      'Digestive upsets are usually short-lived. Focus on hydration, gut-friendly foods, and identify triggers.',
    medicines: [
      'Antacids such as Digene/Gelusil after meals for acidity.',
      'Racecadotril or probiotics as prescribed for loose stools.',
      'ORS solution after every episode of diarrhea to replace fluids.',
    ],
    selfCare: [
      'Avoid spicy, oily foods and alcohol until symptoms resolve.',
      'Eat bland foods like bananas, rice, applesauce, toast (BRAT diet).',
    ],
    lifestyle: [
      'Wash hands before meals and ensure safe drinking water.',
      'Space meals into smaller portions to reduce gastric load.',
    ],
    doctorAdvice: [
      'Consult a doctor if diarrhea lasts >48 hours, stools contain blood, or there is persistent vomiting.',
      'People with kidney disease or pregnancy should seek early guidance before taking medicines.',
    ],
    emergencySigns: [
      'Signs of dehydration—sunken eyes, reduced urine, extreme weakness.',
      'Severe abdominal pain, high fever, or vomiting blood.',
    ],
    keywords: ['stomach ache', 'acidity', 'diarrhea', 'gas', 'vomiting'],
  },
  {
    id: 'allergy',
    title: 'Skin Allergy or Hives',
    summary:
      'Most rashes respond to antihistamines and avoiding triggers. Watch for rapid swelling or breathing issues.',
    medicines: [
      'Levocetirizine 5 mg once daily (causes mild drowsiness).',
      'Hydrocortisone or calamine lotion for itching, as advised.',
    ],
    selfCare: [
      'Apply cool compresses and keep nails trimmed to prevent scratching.',
      'Identify triggers—new food, cosmetics, detergents—and avoid them.',
    ],
    lifestyle: [
      'Wear loose cotton clothing and keep skin moisturised with hypoallergenic creams.',
      'Use fragrance-free detergents and mild soaps.',
    ],
    doctorAdvice: [
      'Consult a dermatologist if rash persists >1 week, recurs frequently, or blisters develop.',
      'Asthmatics or people with previous severe allergies should keep a doctor-prescribed epinephrine pen.',
    ],
    emergencySigns: [
      'Swelling of lips, tongue, face, or throat.',
      'Wheezing, difficulty breathing, or dizziness—possible anaphylaxis.',
    ],
    keywords: ['allergy', 'rash', 'urticaria', 'itching', 'hives'],
  },
  {
    id: 'mental-health',
    title: 'Stress, Anxiety, and Sleep Hygiene',
    summary:
      'Mental wellbeing impacts physical health. Build daily rituals to lower stress and improve sleep.',
    medicines: [
      'Use prescribed anxiolytics or antidepressants consistently—do not stop suddenly without medical advice.',
      'Avoid self-medicating with alcohol, sedatives, or unverified herbal pills.',
    ],
    selfCare: [
      'Practice 10-minute deep breathing or guided meditation twice daily.',
      'Keep a gratitude or mood journal to track triggers and positive moments.',
    ],
    lifestyle: [
      'Maintain 7–8 hours of sleep; keep gadgets away 1 hour before bed.',
      'Include physical activity—walking, yoga, or dance—to release endorphins.',
    ],
    doctorAdvice: [
      'Speak with a counsellor or psychologist if stress affects relationships, work, or daily tasks.',
      'Call a helpline immediately if you experience persistent hopelessness or thoughts of self-harm.',
    ],
    emergencySigns: [
      'Sudden behaviour changes, hallucinations, or self-harm risk—seek emergency psychiatric care.',
    ],
    keywords: ['stress', 'anxiety', 'sleep', 'mental health', 'panic', 'depression'],
  },
  {
    id: 'pregnancy',
    title: 'Prenatal Care (Pregnancy)',
    summary:
      'Prenatal visits and mindful nutrition support healthy pregnancy for mother and baby.',
    medicines: [
      'Continue prenatal vitamins with folic acid (400 mcg) and iron as prescribed.',
      'Avoid NSAIDs like ibuprofen after 20 weeks unless your obstetrician approves.',
    ],
    selfCare: [
      'Eat small, frequent meals to reduce acidity and nausea.',
      'Stay hydrated and include calcium-rich foods (milk, ragi, leafy greens).',
    ],
    lifestyle: [
      'Perform moderate exercise—prenatal yoga, walking—after doctor clearance.',
      'Track foetal movements during third trimester and note any reduction.',
    ],
    doctorAdvice: [
      'Attend scheduled antenatal visits, scans, and blood tests.',
      'Call your obstetrician for bleeding, fluid leakage, severe cramps, headache, or vision changes.',
    ],
    emergencySigns: [
      'Reduced foetal movement, sudden swelling of hands/face, or seizures (possible preeclampsia).',
      'Severe abdominal pain or bleeding—go to emergency immediately.',
    ],
    keywords: ['pregnancy', 'prenatal', 'expecting', 'folic acid', 'morning sickness'],
  },
  {
    id: 'child-health',
    title: 'Child Health & Fever',
    summary:
      'Children recover quickly with rest and hydration. Dosing must always match age and weight.',
    medicines: [
      'Use paediatric paracetamol syrup 15 mg/kg per dose every 6 hours (consult a paediatrician for exact chart).',
      'Avoid giving adult medicines like aspirin or cold combinations without prescription.',
    ],
    selfCare: [
      'Offer oral rehydration solution, soups, and easy-to-digest foods.',
      'Keep the child lightly dressed and sponge with lukewarm water if fever rises.',
    ],
    lifestyle: [
      'Maintain vaccination schedule and regular playtime with adequate sleep.',
      'Clean toys frequently and ensure handwashing to reduce infections.',
    ],
    doctorAdvice: [
      'Consult a paediatrician if fever lasts beyond 48 hours, child is lethargic, or refuses fluids.',
      'Track urine output; fewer wet diapers can signal dehydration.',
    ],
    emergencySigns: [
      'Seizures, stiff neck, or continuous vomiting.',
      'Rash with bleeding spots or breathing difficulty—seek emergency care.',
    ],
    keywords: ['child', 'paediatric', 'baby', 'kid fever', 'syrup dose'],
  },
  {
    id: 'first-aid',
    title: 'First Aid and Minor Injuries',
    summary:
      'Quick basic first aid prevents infection and stabilises injuries before medical care.',
    medicines: [
      'Keep antiseptic solution, povidone-iodine, sterile gauze, and adhesive bandages in a kit.',
      'Paracetamol for mild pain; seek medical advice for stronger analgesics.',
    ],
    selfCare: [
      'For cuts: wash with running water, apply antiseptic, and cover with clean dressing.',
      'For burns: cool under running water for 10 minutes, apply aloe gel, avoid bursting blisters.',
    ],
    lifestyle: [
      'Store a ready first-aid kit at home and workplace; check expiry of medicines.',
      'Learn CPR basics from certified sources or community classes.',
    ],
    doctorAdvice: [
      'Seek medical help for deep cuts, animal bites, eye injuries, or burns on face/joints.',
      'Update tetanus vaccination if last dose was over 5 years ago for dirty wounds.',
    ],
    emergencySigns: [
      'Heavy bleeding not controlled with pressure.',
      'Signs of shock—pale, clammy skin, rapid pulse, confusion—call emergency services.',
    ],
    keywords: ['first aid', 'injury', 'cut', 'burn', 'bandage', 'bleeding'],
  },
  {
    id: 'respiratory',
    title: 'Breathing Difficulty & Asthma',
    summary:
      'Asthma and reactive airway issues need quick relief medicines plus long-term inhaler routines.',
    medicines: [
      'Use prescribed controller inhaler (e.g., budesonide-formoterol) twice daily.',
      'Keep reliever inhaler (salbutamol/levalbuterol) handy for sudden wheeze.',
    ],
    selfCare: [
      'Always use a spacer with inhalers and rinse mouth after steroid inhalers.',
      'Track peak flow readings if advised by your pulmonologist.',
    ],
    lifestyle: [
      'Avoid smoke, dust, and known allergens. Keep bedding dust-free and use air filters if needed.',
      'Warm up well before exercise and follow an asthma action plan.',
    ],
    doctorAdvice: [
      'Schedule review if reliever is needed more than 2 times per week or night symptoms wake you up.',
      'Vaccinate against flu and pneumonia as per doctor recommendations.',
    ],
    emergencySigns: [
      'Reliever required every 3–4 hours or no relief within 10 minutes of inhaler use.',
      'Blue lips/nails, difficulty speaking due to breathlessness—call emergency services.',
    ],
    keywords: ['asthma', 'wheezing', 'breathless', 'inhaler', 'respiratory'],
  },
  {
    id: 'heart',
    title: 'Chest Pain & Heart Attack Warning',
    summary:
      'Chest discomfort with pressure or heaviness can be cardiac. Timely action saves heart muscle.',
    medicines: [
      'Chew one aspirin 150–325 mg if not allergic and no contraindications, while seeking emergency care.',
      'Do not self-medicate with painkillers if chest pain is unexplained.',
    ],
    selfCare: [
      'Stop activity immediately, sit upright, loosen tight clothing.',
      'Practice slow breathing to reduce anxiety while awaiting emergency help.',
    ],
    lifestyle: [
      'Long-term: manage cholesterol, exercise 150 minutes/week, and quit smoking.',
      'Track blood pressure, sugars, and weight to reduce cardiac risk.',
    ],
    doctorAdvice: [
      'Arrange urgent cardiac evaluation (ECG, enzymes) if symptoms are suspicious.',
      'Follow-up with a cardiologist after any ER visit for chest pain.',
    ],
    emergencySigns: [
      'Pain radiating to arm, neck, jaw, or back with sweating or nausea.',
      'Sudden shortness of breath, collapse, or heartbeat irregularities—call an ambulance.',
    ],
    keywords: ['chest pain', 'heart attack', 'cardiac', 'pressure', 'angina'],
  },
  {
    id: 'hydration',
    title: 'Hydration & Immunity Support',
    summary:
      'Adequate hydration keeps organs functioning and helps medicines absorb effectively.',
    medicines: [
      'Electrolyte powders or ORS for heavy sweating, diarrhoea, or heat exposure.',
    ],
    selfCare: [
      'Aim for 8–10 glasses of water; include coconut water, buttermilk, or infused water.',
      'Limit caffeinated sodas and alcohol, which can dehydrate.',
    ],
    lifestyle: [
      'Carry a bottle, set hourly reminders, or use hydration tracking apps.',
      'Eat water-rich foods: cucumbers, watermelon, oranges.',
    ],
    doctorAdvice: [
      'People with kidney, liver, or heart disease should confirm ideal fluid intake with doctors.',
    ],
    emergencySigns: [
      'Dizziness, racing heartbeat, confusion, or very dark urine—seek immediate medical review.',
    ],
    keywords: ['hydration', 'water', 'dehydration', 'drink', 'immunity'],
  },
];

const QUICK_PROMPTS = [
  'I have fever and body ache—what should I do?',
  'Suggest medicines and care tips for common cold',
  'How can I control high blood pressure safely?',
  'I need diabetes-friendly meal and medicine guidance',
  'What is the first aid for a burn or cut?',
  'Tips to reduce stress and sleep better',
  'What should I watch for during pregnancy?',
  'My child has fever—how can I help?',
];

const formatList = (title: string, items: string[]) => {
  if (!items || items.length === 0) return '';
  const list = items.map((entry) => `• ${entry}`).join('\n');
  return `\n${title}:\n${list}`;
};

const formatKnowledgeResponse = (item: KnowledgeItem) => {
  return [
    `${item.title}`,
    `Summary: ${item.summary}`,
    formatList('Recommended medicines', item.medicines),
    formatList('Self-care', item.selfCare),
    formatList('Lifestyle tips', item.lifestyle),
    formatList('Doctor guidance', item.doctorAdvice),
    formatList('Emergency signs', item.emergencySigns),
  ]
    .filter(Boolean)
    .join('\n');
};

interface HealthChatbotProps {
  onClose?: () => void;
  expanded?: boolean;
  onToggleExpand?: () => void;
}

const HealthChatbot: React.FC<HealthChatbotProps> = ({ onClose, expanded = false, onToggleExpand }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      sender: 'bot',
      text: 'Hi! I am your health assistant. Ask me about symptoms, medicine routines, or staying well. For emergencies, contact your doctor or local helpline immediately.',
      timestamp: Date.now(),
    },
  ]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);

  const matcher = useMemo(() => {
    return (userText: string): KnowledgeItem[] => {
      const query = userText.toLowerCase();
      const scored: { item: KnowledgeItem; score: number }[] = [];

      KNOWLEDGE_BASE.forEach((item) => {
        let score = 0;
        item.keywords.forEach((keyword) => {
          if (query.includes(keyword)) {
            score += keyword.length;
          }
        });

        if (score > 0) {
          scored.push({ item, score });
        }
      });

      scored.sort((a, b) => b.score - a.score);
      return scored.slice(0, 3).map((entry) => entry.item);
    };
  }, []);

  const pushMessage = (sender: 'user' | 'bot', text: string) => {
    setMessages((prev) => [...prev, { sender, text, timestamp: Date.now() }]);
  };

  const handleUserMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    pushMessage('user', trimmed);
    setInput('');
    setTyping(true);

    setTimeout(() => {
      const matches = matcher(trimmed);
      if (matches.length > 0) {
        matches.forEach((item, index) => {
          const prefix = index === 0 ? 'Here is some guidance tailored for you:' : 'More to consider:';
          const response = `${prefix}\n${formatKnowledgeResponse(item)}`;
          pushMessage('bot', response);
        });
        pushMessage(
          'bot',
          'For personalised care, book a doctor visit through the Doctors tab or call your nearest clinic. Monitor symptoms and seek emergency help if serious warning signs appear.'
        );
      } else {
        pushMessage(
          'bot',
          "I'm here to help with general wellness advice. If you have chest pain, severe breathlessness, sudden weakness, or other alarming symptoms, treat it as an emergency and contact medical services immediately. For personalised evaluation, please consult a certified healthcare professional or use our doctor finder."
        );
      }
      pushMessage(
        'bot',
        'Would you like to explore our doctor search, medicine reminders, or pharmacy services? I can guide you.'
      );
      setTyping(false);
    }, 600);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    handleUserMessage(input);
  };

  const containerClasses = expanded
    ? 'flex flex-col h-full w-full max-w-5xl bg-white rounded-3xl shadow-2xl border border-blue-100 overflow-hidden'
    : 'flex flex-col h-full max-h-[520px] w-full max-w-md bg-white rounded-3xl shadow-2xl border border-blue-100 overflow-hidden';

  return (
    <div className={containerClasses}>
      <header className="bg-gradient-to-r from-blue-500 to-indigo-500 text-white px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-white/20 p-2 rounded-xl">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold">Health Assistant</h2>
            <p className="text-xs text-white/80">
              Wellness tips, medication reminders, and triage guidance
            </p>
          </div>
        </div>
        {onClose && (
          <div className="flex items-center gap-2">
            {onToggleExpand && (
              <button
                onClick={onToggleExpand}
                className="p-2 rounded-full hover:bg-white/20 transition"
                aria-label={expanded ? 'Exit full screen' : 'Expand to full screen'}
              >
                {expanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-white/20 transition"
              aria-label="Close chatbot"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </header>

      <div className={`flex-1 overflow-y-auto px-5 py-4 space-y-4 bg-blue-50/30 ${expanded ? '' : ''}`}>
        {messages.map((message) => (
          <div
            key={message.timestamp}
            className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm transition transform ${{
                user: 'bg-blue-500 text-white rounded-br-sm',
                bot: 'bg-white text-gray-800 border border-blue-100 rounded-bl-sm',
              }[message.sender]}`}
            >
              {message.text}
            </div>
          </div>
        ))}

        {typing && (
          <div className="flex items-center gap-2 text-xs text-blue-500 animate-pulse">
            <Sparkles className="h-3 w-3" />
            Preparing guidance...
          </div>
        )}
      </div>

      <div className="px-5 py-3 border-t border-blue-100 space-y-3 bg-white">
        <div className="grid grid-cols-2 gap-2">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              onClick={() => handleUserMessage(prompt)}
              className="text-xs bg-blue-50 text-blue-600 hover:bg-blue-100 px-3 py-2 rounded-xl text-left transition shadow-sm"
            >
              {prompt}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask about symptoms, medicines, or wellness..."
            className="flex-1 px-4 py-3 text-sm border border-blue-200 rounded-2xl focus:ring-2 focus:ring-blue-400 focus:border-transparent outline-none bg-blue-50"
          />
          <button
            type="submit"
            className="p-3 bg-blue-500 hover:bg-blue-600 text-white rounded-2xl transition shadow-lg disabled:opacity-50"
            disabled={!input.trim()}
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
        <p className="text-[11px] text-gray-400 text-center">
          Information provided is general in nature and not a substitute for professional medical advice.
        </p>
      </div>
    </div>
  );
};

export default HealthChatbot;
