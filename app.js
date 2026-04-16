// --- STATE MANAGEMENT ---
let isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
let userBalance = parseFloat(localStorage.getItem('userBalance')) || 12500;
let currentEscrowId = localStorage.getItem('currentEscrowId');
let transactions = JSON.parse(localStorage.getItem('transactions')) || [
  { id: 3, date: 'Oct 25, 2026', type: 'Transfer', counterparty: 'TechStorePH', desc: 'Used Laptop Core i5', amount: 1500, status: 'On Hold' },
  { id: 2, date: 'Oct 24, 2026', type: 'Deposit', counterparty: 'Linked Bank Account', desc: 'Deposit', amount: 5000, status: 'Completed' },
  { id: 1, date: 'Oct 19, 2026', type: 'Transfer', counterparty: 'FreelanceHub', desc: 'Services', amount: 3400, status: 'Disputed' }
];

function saveState() {
  localStorage.setItem('isLoggedIn', isLoggedIn);
  localStorage.setItem('userBalance', userBalance);
  localStorage.setItem('transactions', JSON.stringify(transactions));
  if(currentEscrowId) localStorage.setItem('currentEscrowId', currentEscrowId);
}

function formatPHP(amount) {
  return '₱ ' + amount.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
}

function getCurrentDate() {
  return new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// --- AUTHENTICATION & KYC REGISTRATION ---
function handleLogin(e) {
  e.preventDefault();
  isLoggedIn = true;
  saveState();
  window.location.href = 'dashboard.html';
}

function logout() {
  isLoggedIn = false;
  saveState();
  window.location.href = 'index.html';
}

function handleRegister(e) {
  e.preventDefault();
  const pass = document.getElementById('reg-pass').value;
  const conf = document.getElementById('reg-confirm').value;
  if(pass !== conf) { alert("Error: Passwords do not match."); return; }

  // Grab user data
  const fname = document.getElementById('reg-fname').value;
  const lname = document.getElementById('reg-lname').value;
  const email = document.getElementById('reg-email').value;
  const idType = document.getElementById('reg-idtype').value;
  const fileInput = document.getElementById('reg-photo');
  
  if (fileInput && fileInput.files && fileInput.files[0]) {
    const reader = new FileReader();
    reader.onload = function(event) {
      const img = new Image();
      img.onload = function() {
        // Compress image to fit in local storage
        const canvas = document.createElement('canvas'); 
        const MAX_WIDTH = 600; 
        const scaleSize = MAX_WIDTH / img.width; 
        canvas.width = MAX_WIDTH; 
        canvas.height = img.height * scaleSize;
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        
        // Save to Shared KYC Database
        let pendingKYC = JSON.parse(localStorage.getItem('pendingKYC')) || [];
        pendingKYC.push({ 
          id: Date.now(), 
          name: fname + " " + lname, 
          email: email, 
          idType: idType, 
          imageData: canvas.toDataURL('image/jpeg', 0.6) 
        });
        
        try {
          localStorage.setItem('pendingKYC', JSON.stringify(pendingKYC));
          localStorage.setItem('kycStatus', 'Pending'); 
          alert("Registration Successful!\n\nYour identity verification documents are under review by our Admin Team. You can now login to your account.");
          window.location.href = 'index.html';
        } catch (error) { 
          alert("Error: Image file is too large to save locally. Please try a smaller image."); 
        }
      }; 
      img.src = event.target.result;
    }; 
    reader.readAsDataURL(fileInput.files[0]);
  }
}

function handleForgotPassword(e) {
  e.preventDefault();
  alert("Verification Sent!\n\nA password reset OTP has been sent to your registered contact. Please follow the instructions to secure your account.");
  window.location.href = 'index.html';
}

// --- TRANSACTIONS ---
function handleDeposit(e) {
  e.preventDefault();
  const amt = parseFloat(document.getElementById('deposit-amount').value);
  const src = document.getElementById('deposit-source').value;
  if(amt > 0) {
    userBalance += amt;
    transactions.unshift({ id: Date.now(), date: getCurrentDate(), type: 'Deposit', counterparty: src, desc: 'Deposit', amount: amt, status: 'Completed' });
    saveState();
    alert(`Successfully deposited ${formatPHP(amt)} from ${src}.`);
    window.location.href = 'dashboard.html';
  }
}

function handleWithdraw(e) {
  e.preventDefault();
  const amt = parseFloat(document.getElementById('withdraw-amount').value);
  const dest = document.getElementById('withdraw-dest').value;
  if(amt > userBalance) { alert("Error: Insufficient funds in your wallet."); return; }
  if(amt > 0) {
    userBalance -= amt;
    transactions.unshift({ id: Date.now(), date: getCurrentDate(), type: 'Withdrawal', counterparty: dest, desc: 'Withdrawal', amount: amt, status: 'Completed' });
    saveState();
    alert(`Successfully withdrew ${formatPHP(amt)} to ${dest}.`);
    window.location.href = 'dashboard.html';
  }
}

function handleTransfer(e) {
  e.preventDefault();
  const amt = parseFloat(document.getElementById('transfer-amount').value);
  const receiver = document.getElementById('transfer-receiver').value;
  const desc = document.getElementById('transfer-desc').value;
  
  if (amt > userBalance) { alert("Error: Insufficient funds to secure this transfer in escrow."); return; }
  if (amt > 0) {
    userBalance -= amt;
    transactions.unshift({ id: Date.now(), date: getCurrentDate(), type: 'Transfer', counterparty: receiver, desc: desc, amount: amt, status: 'On Hold' });
    saveState();
    alert(`Protected Transfer Initiated.\n\n${formatPHP(amt)} has been secured in escrow for ${receiver}.`);
    window.location.href = 'dashboard.html';
  }
}

// --- ESCROW LOGIC ---
function viewEscrow(id) {
  currentEscrowId = id;
  saveState();
  window.location.href = 'escrow.html';
}

function confirmReceipt() {
  const id = parseInt(localStorage.getItem('currentEscrowId'));
  const txnIndex = transactions.findIndex(t => t.id === id);
  if (txnIndex !== -1) {
    transactions[txnIndex].status = 'Completed';
    saveState();
    alert("Funds Released to Seller! Thank you for using SafeTransfer.");
    window.location.href = 'dashboard.html';
  }
}

function submitDispute(e) {
  e.preventDefault();
  const id = parseInt(localStorage.getItem('currentEscrowId'));
  const txnIndex = transactions.findIndex(t => t.id === id);
  if (txnIndex !== -1) {
    transactions[txnIndex].status = 'Disputed';
    saveState();
    alert("Evidence Submitted. Our team will review the case within 48 hours.");
    window.location.href = 'dashboard.html';
  }
}

// --- ON LOAD RENDERING ---
document.addEventListener('DOMContentLoaded', () => {

  const path = window.location.pathname.toLowerCase();
  const isIndexPage = path.includes('index.html') || path.endsWith('/');
  if (isLoggedIn && isIndexPage) {
    window.location.href = 'dashboard.html';
    return; 
  }

  const navLogout = document.getElementById('nav-logout');
  if (navLogout) navLogout.style.display = isLoggedIn ? 'block' : 'none';

  const displayBalance = document.getElementById('display-balance');
  const tbody = document.getElementById('transaction-table-body');
  
  if (displayBalance) displayBalance.textContent = formatPHP(userBalance);
  
  if (tbody) {
    tbody.innerHTML = '';
    transactions.forEach(txn => {
      const tr = document.createElement('tr');
      let statusHtml = '';
      
      if(txn.status === 'Completed') statusHtml = `<span class="status-badge status-completed">Completed</span>`;
      else if (txn.status === 'Disputed') statusHtml = `<span class="status-badge status-disputed">Disputed</span>`;
      else if (txn.status === 'Refunded') statusHtml = `<span class="status-badge" style="background:#e3f2fd; color:#1565c0; border: 1px solid #90caf9;">Refunded</span>`;
      else if (txn.status === 'On Hold') {
        statusHtml = `<span class="status-badge status-hold">On Hold</span> <button class="btn btn-auto" style="padding: 2px 8px; margin-left: 10px; font-size: 0.75rem;" onclick="viewEscrow(${txn.id})">Manage</button>`;
      }

      let isDeduct = (txn.type === 'Transfer' || txn.type === 'Withdrawal') && txn.status !== 'Refunded';
      let amountColor = isDeduct ? '#c62828' : '#2e7d32';
      let amountSign = isDeduct ? '-' : '+';
      
      if (txn.status === 'Refunded') {
        amountColor = '#1565c0';
        amountSign = '+';
      }
      
      tr.innerHTML = `
        <td>${txn.date}</td>
        <td>${txn.type}</td>
        <td>${txn.counterparty}</td>
        <td style="font-weight: bold; color: ${amountColor};">${amountSign}${formatPHP(txn.amount)}</td>
        <td>${statusHtml}</td>
      `;
      tbody.appendChild(tr);
    });
  }

  const escrowStatusEl = document.getElementById('escrow-status-text');
  if (escrowStatusEl) {
    const id = parseInt(localStorage.getItem('currentEscrowId'));
    const txn = transactions.find(t => t.id === id);
    if (txn) {
      document.getElementById('escrow-counterparty').textContent = txn.counterparty;
      document.getElementById('escrow-item').textContent = txn.desc;
      document.getElementById('escrow-amount').textContent = formatPHP(txn.amount);
      if(txn.status !== 'On Hold') {
          escrowStatusEl.textContent = txn.status.toUpperCase();
          escrowStatusEl.style.color = txn.status === 'Completed' ? '#155724' : (txn.status === 'Refunded' ? '#1565c0' : '#c62828');
          document.getElementById('escrow-actions').style.display = 'none'; 
      }
    }
  }

  const darkModeToggle = document.getElementById("dark-mode-toggle");
  function applyDarkMode(enabled) {
    document.body.classList[enabled ? 'add' : 'remove']("dark-mode");
    if(darkModeToggle) darkModeToggle.textContent = enabled ? "☀️" : "🌙";
  }
  applyDarkMode(localStorage.getItem("darkModeEnabled") === "true");
  if (darkModeToggle) {
    darkModeToggle.addEventListener("click", () => {
      const enabled = document.body.classList.toggle("dark-mode");
      localStorage.setItem("darkModeEnabled", enabled);
      applyDarkMode(enabled);
    });
  }
});	