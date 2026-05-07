# MortgageIQ — AI Chatbot
## INT428 · AI Applications Project · Powered by Groq API

---

## 🚀 Quick Start

1. **Open** `index.html` in any modern browser
2. **Add Groq API Key** — open `js/chatbot.js` and replace `YOUR_GROQ_API_KEY_HERE`
   Get your **FREE** key at https://console.groq.com/ (takes ~1 min)
3. Start chatting!

---

## 📁 Project Structure

```
mortgage-chatbot/
├── index.html          ← Main application (open this)
├── css/
│   └── style.css       ← Dark blue theme
├── js/
│   ├── calculator.js   ← EMI calculation engine
│   └── chatbot.js      ← Groq API integration ← EDIT THIS
└── README.md
```

---

## 🔑 API Key Setup (2 steps)

Step 1 — Get free key: https://console.groq.com/ → API Keys → Create

Step 2 — Open js/chatbot.js, find line 8 and replace:

  const API_KEY = 'YOUR_GROQ_API_KEY_HERE';
  // Replace with your actual key:
  const API_KEY = 'gsk_xxxxxxxxxxxxxxxxxxxxxxxx';

Save and refresh browser. Done!

---

## 🤖 Groq Model Options (line 15 in chatbot.js)

  llama-3.3-70b-versatile   → Best quality (DEFAULT)
  llama-3.1-8b-instant      → Fastest responses
  mixtral-8x7b-32768        → Best for long conversations

---

## 🧮 EMI Formula

  EMI = P × r × (1 + r)^n / [(1 + r)^n - 1]

  P = Principal (₹)
  r = Annual Rate / 12 / 100
  n = Years × 12

---

## 💬 Sample Questions

- "Calculate EMI for ₹50 lakh at 8.5% for 20 years"
- "Fixed vs floating interest rate difference?"
- "How does prepayment reduce my loan?"
- "Compare 15yr vs 30yr for ₹40 lakh at 9%"
- "Tax benefits on home loan in India?"

---

Technologies: HTML5, CSS3, Vanilla JS, Groq API, LLaMA 3.3 70B
INT428 · AI Applications · 2025
