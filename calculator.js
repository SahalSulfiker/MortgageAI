// ─── MORTGAGE CALCULATOR ENGINE ────────────────────────────────

/**
 * Calculate monthly EMI using standard formula:
 * EMI = P × r × (1 + r)^n / [(1 + r)^n − 1]
 */
function calculateEMI(principal, annualRate, tenureYears) {
  const r = annualRate / 100 / 12;           // monthly rate
  const n = tenureYears * 12;               // total months
  if (r === 0) return principal / n;
  const emi = principal * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1);
  return emi;
}

function calculateMortgageDetails(principal, annualRate, tenureYears) {
  const emi     = calculateEMI(principal, annualRate, tenureYears);
  const n       = tenureYears * 12;
  const total   = emi * n;
  const interest = total - principal;
  return { emi, total, interest, n };
}

function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0
  }).format(amount);
}

function formatINRDecimal(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 2
  }).format(amount);
}

/**
 * Generate amortization schedule (first 12 months)
 */
function generateAmortization(principal, annualRate, tenureYears) {
  const r   = annualRate / 100 / 12;
  const n   = tenureYears * 12;
  const emi = calculateEMI(principal, annualRate, tenureYears);
  let balance = principal;
  const rows = [];

  for (let i = 1; i <= Math.min(12, n); i++) {
    const interestPart = balance * r;
    const principalPart = emi - interestPart;
    balance -= principalPart;
    rows.push({
      month: i, emi, principalPart, interestPart,
      balance: Math.max(0, balance)
    });
  }
  return rows;
}

// Quick Calculator UI
function quickCalculate() {
  const principal = parseFloat(document.getElementById('loanAmount').value);
  const rate      = parseFloat(document.getElementById('interestRate').value);
  const tenure    = parseFloat(document.getElementById('tenure').value);

  if (isNaN(principal) || isNaN(rate) || isNaN(tenure) || principal <= 0 || rate <= 0 || tenure <= 0) {
    alert('Please enter valid values for all fields.');
    return;
  }

  const { emi, total, interest } = calculateMortgageDetails(principal, rate, tenure);
  document.getElementById('emiResult').textContent      = formatINR(emi);
  document.getElementById('interestResult').textContent  = formatINR(interest);
  document.getElementById('totalResult').textContent     = formatINR(total);
  document.getElementById('resultCard').style.display    = 'block';
}
