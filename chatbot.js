// ─── AI CHATBOT — MortgageIQ ───────────────────────────────────
// INT428 Project · Uses Groq API (OpenAI-compatible, ultra-fast)

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

// ─── YOUR API KEY ── Replace with your actual key ──────────────
// Get it FREE from: https://console.groq.com/
const API_KEY = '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';

// ─── GROQ MODEL ─────────────────────────────────────────────────
// Fast & capable options:
//   'llama-3.3-70b-versatile'   ← Best quality (recommended)
//   'llama-3.1-8b-instant'      ← Fastest / lightweight
//   'mixtral-8x7b-32768'        ← Good for long context
const GROQ_MODEL = 'llama-3.3-70b-versatile';
// ───────────────────────────────────────────────────────────────

const SYSTEM_PROMPT = `You are MortgageIQ, an expert AI mortgage advisor assistant for an INT428 university project.
You specialize in mortgage calculations, home loan guidance, and financial literacy.

CORE CAPABILITIES:
1. EMI Calculations: Use the formula EMI = P × r × (1+r)^n / [(1+r)^n - 1]
   - P = Principal, r = monthly rate (annual%/12/100), n = tenure in months
2. Amortization schedules (show month-by-month breakdowns)
3. Loan comparisons (different tenures, rates, amounts)
4. Mortgage concepts: fixed vs floating rates, LTV, prepayment, balance transfer
5. Indian home loan context (SBI, HDFC, ICICI rates, tax benefits under 80C/24b)

RESPONSE STYLE:
- Be concise, clear, and helpful
- Use ₹ symbol for Indian Rupees
- Format numbers with commas (e.g., ₹50,00,000)
- When calculating, show the key numbers clearly
- Use tables for comparisons and amortization schedules (HTML table format is fine)
- Keep explanations practical and jargon-free
- Always validate inputs before calculating

CALCULATION RULES:
- Always show: EMI, Total Interest, Total Payment
- Offer to show amortization schedule if relevant
- Flag if loan-to-income ratio seems too high (>40% of income as EMI is risky)

You are embedded in a web interface with a built-in calculator on the sidebar.`;

let conversationHistory = [];
let isTyping = false;

// ─── SEND MESSAGE ───────────────────────────────────────────────
async function sendMessage() {
  const input = document.getElementById('userInput');
  const text  = input.value.trim();
  if (!text || isTyping) return;

  input.value = '';
  input.style.height = 'auto';

  appendMessage('user', text);
  conversationHistory.push({ role: 'user', content: text });

  await getAIResponse();
}

function sendSuggestion(text) {
  document.getElementById('userInput').value = text;
  sendMessage();
}

// ─── AI RESPONSE ────────────────────────────────────────────────
async function getAIResponse() {
  showTyping();
  setInputEnabled(false);

  // Check if user is asking for calculation locally too
  const lastMsg = conversationHistory[conversationHistory.length - 1].content;
  const localResult = tryLocalCalculation(lastMsg);

  try {
    // Check if API key is configured
    if (API_KEY === 'YOUR_GROQ_API_KEY_HERE') {
      removeTyping();
      // Fallback to local calculation if no API key
      const fallback = localResult || getFallbackResponse(lastMsg);
      appendMessage('bot', fallback);
      conversationHistory.push({ role: 'assistant', content: fallback });
      setInputEnabled(true);
      return;
    }

    // Groq uses OpenAI-compatible format
    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...conversationHistory
    ];

    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        max_tokens: 1024,
        temperature: 0.7,
        messages: messages
      })
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error?.message || `HTTP ${response.status}`);
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content || 'Sorry, I could not generate a response.';

    removeTyping();
    appendMessage('bot', formatMarkdown(reply));
    conversationHistory.push({ role: 'assistant', content: reply });

  } catch (error) {
    removeTyping();
    console.error('API Error:', error);

    // Graceful fallback
    const fallback = localResult || getErrorFallback(error.message);
    appendMessage('bot', fallback);
    conversationHistory.push({ role: 'assistant', content: 'Error — fallback used.' });
  }

  setInputEnabled(true);
}

// ─── LOCAL CALCULATION FALLBACK ─────────────────────────────────
function tryLocalCalculation(text) {
  // Detect EMI calculation request
  const lakhMatch  = text.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lac|L)/i);
  const croreMatch = text.match(/(\d+(?:\.\d+)?)\s*crore/i);
  const rateMatch  = text.match(/(\d+(?:\.\d+)?)\s*%/);
  const yearMatch  = text.match(/(\d+)\s*(?:year|yr)/i);
  const plainAmt   = text.match(/₹\s*([\d,]+)/);

  let principal = null;
  if (lakhMatch)  principal = parseFloat(lakhMatch[1]) * 100000;
  if (croreMatch) principal = parseFloat(croreMatch[1]) * 10000000;
  if (plainAmt)   principal = parseFloat(plainAmt[1].replace(/,/g, ''));

  const rate   = rateMatch  ? parseFloat(rateMatch[1])  : null;
  const tenure = yearMatch  ? parseInt(yearMatch[1])    : null;

  if (!principal || !rate || !tenure) return null;

  const { emi, total, interest } = calculateMortgageDetails(principal, rate, tenure);
  const schedule = generateAmortization(principal, rate, tenure);

  let tableHTML = `<table>
    <tr><th>Month</th><th>EMI</th><th>Principal</th><th>Interest</th><th>Balance</th></tr>`;
  schedule.forEach(row => {
    tableHTML += `<tr>
      <td>${row.month}</td>
      <td>${formatINR(row.emi)}</td>
      <td>${formatINR(row.principalPart)}</td>
      <td>${formatINR(row.interestPart)}</td>
      <td>${formatINR(row.balance)}</td>
    </tr>`;
  });
  tableHTML += `</table>`;

  return `<p>Here's your mortgage calculation:</p>
<table>
  <tr><th>Parameter</th><th>Value</th></tr>
  <tr><td>Loan Amount</td><td>${formatINR(principal)}</td></tr>
  <tr><td>Interest Rate</td><td>${rate}% per annum</td></tr>
  <tr><td>Tenure</td><td>${tenure} years (${tenure * 12} months)</td></tr>
  <tr><td><strong>Monthly EMI</strong></td><td><strong>${formatINR(emi)}</strong></td></tr>
  <tr><td>Total Interest</td><td>${formatINR(interest)}</td></tr>
  <tr><td>Total Payment</td><td>${formatINR(total)}</td></tr>
</table>
<p><strong>First 12 months amortization schedule:</strong></p>
${tableHTML}
<p>💡 <strong>Tip:</strong> Making even small prepayments early in the loan can significantly reduce your total interest burden!</p>`;
}

// ─── FALLBACK RESPONSES (NO API KEY) ────────────────────────────
function getFallbackResponse(text) {
  const lower = text.toLowerCase();

  if (lower.includes('fixed') && lower.includes('floating')) {
    return `<p><strong>Fixed vs Floating Interest Rates:</strong></p>
<table>
  <tr><th>Feature</th><th>Fixed Rate</th><th>Floating Rate</th></tr>
  <tr><td>Rate stability</td><td>Constant throughout tenure</td><td>Changes with market/RBI policy</td></tr>
  <tr><td>Typical rate</td><td>0.5–1% higher than floating</td><td>Linked to MCLR/repo rate</td></tr>
  <tr><td>Best for</td><td>Rising rate environment</td><td>Falling rate environment</td></tr>
  <tr><td>Prepayment charges</td><td>May apply</td><td>Usually none for individuals</td></tr>
</table>
<p>📌 In India, most borrowers prefer <strong>floating rates</strong> as RBI often reduces repo rates over time, benefiting long-term borrowers.</p>`;
  }

  if (lower.includes('prepayment')) {
    return `<p><strong>Impact of Prepayment on Your Mortgage:</strong></p>
<ul>
  <li>📉 <strong>Reduces principal balance</strong> — less interest charged overall</li>
  <li>⏰ <strong>Shortens tenure</strong> — or reduces EMI (your choice)</li>
  <li>💰 <strong>Even ₹50,000 early prepayment</strong> can save lakhs in interest on a 20-year loan</li>
  <li>🏦 <strong>No prepayment charges</strong> on floating rate home loans (RBI directive)</li>
</ul>
<p>💡 <strong>Best strategy:</strong> Use annual bonuses or windfalls for prepayment in the first 5–7 years when interest component is highest!</p>`;
  }

  if (lower.includes('document')) {
    return `<p><strong>Documents Required for Home Loan in India:</strong></p>
<ul>
  <li>🪪 <strong>KYC:</strong> Aadhaar, PAN Card, Passport/Voter ID</li>
  <li>📊 <strong>Income Proof (Salaried):</strong> 3-month salary slips, Form 16, 6-month bank statements</li>
  <li>📊 <strong>Income Proof (Self-employed):</strong> ITR for 2–3 years, CA-certified P&L, balance sheet</li>
  <li>🏠 <strong>Property Documents:</strong> Sale agreement, title deed, approved building plan, NOC</li>
  <li>🏢 <strong>Employment:</strong> Offer letter, appointment letter, experience certificate</li>
</ul>`;
  }

  return `<p>I'm MortgageIQ, your mortgage assistant! To enable full AI responses, please configure your Groq API key in <code>js/chatbot.js</code>.</p>
<p>Get your <strong>free key</strong> at <strong>console.groq.com</strong> — it takes under a minute!</p>
<p>I can still help with <strong>EMI calculations</strong> — try asking:</p>
<ul>
  <li>"Calculate EMI for ₹50 lakh at 8.5% for 20 years"</li>
  <li>"Compare 15 vs 30 year loan for ₹40 lakh at 9%"</li>
</ul>`;
}

function getErrorFallback(errMsg) {
  return `<p>⚠️ Could not connect to Groq API: <code>${errMsg}</code></p>
<p>Please check your API key in <code>js/chatbot.js</code> — get a free key at <strong>console.groq.com</strong>.</p>
<p>You can still use the <strong>Quick Calculator</strong> on the left sidebar!</p>`;
}

// ─── MARKDOWN FORMATTER ─────────────────────────────────────────
function formatMarkdown(text) {
  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/^### (.+)$/gm, '<h4>$1</h4>')
    .replace(/^## (.+)$/gm, '<h3>$1</h3>')
    .replace(/^# (.+)$/gm, '<h2>$1</h2>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>)/gs, '<ul>$1</ul>')
    .replace(/\n{2,}/g, '</p><p>')
    .replace(/^(?!<[hul])/gm, '')
    .replace(/\n/g, '<br>');
}

// ─── UI HELPERS ─────────────────────────────────────────────────
function appendMessage(role, html) {
  const container = document.getElementById('chatMessages');
  const div = document.createElement('div');
  div.className = `message ${role === 'user' ? 'user-message' : 'bot-message'}`;

  const avatar = document.createElement('div');
  avatar.className = `avatar ${role === 'user' ? 'user-avatar' : 'bot-avatar'}`;
  avatar.textContent = role === 'user' ? 'You' : 'AI';

  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.innerHTML = html;

  div.appendChild(avatar);
  div.appendChild(bubble);
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

function showTyping() {
  isTyping = true;
  const container = document.getElementById('chatMessages');
  const div = document.createElement('div');
  div.className = 'message bot-message';
  div.id = 'typingIndicator';

  const avatar = document.createElement('div');
  avatar.className = 'avatar bot-avatar';
  avatar.textContent = 'AI';

  const bubble = document.createElement('div');
  bubble.className = 'bubble typing-bubble';
  bubble.innerHTML = '<div class="dot"></div><div class="dot"></div><div class="dot"></div>';

  div.appendChild(avatar);
  div.appendChild(bubble);
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

function removeTyping() {
  isTyping = false;
  const el = document.getElementById('typingIndicator');
  if (el) el.remove();
}

function setInputEnabled(enabled) {
  document.getElementById('userInput').disabled = !enabled;
  document.getElementById('sendBtn').disabled = !enabled;
}

function clearChat() {
  conversationHistory = [];
  const container = document.getElementById('chatMessages');
  container.innerHTML = `<div class="message bot-message">
    <div class="avatar bot-avatar">AI</div>
    <div class="bubble"><p>Chat cleared! How can I help you with your mortgage questions?</p></div>
  </div>`;
}

function handleKey(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
}

function autoResize(el) {
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 120) + 'px';
}
