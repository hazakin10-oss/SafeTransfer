// admin-app.js

// --- 1. CONNECT TO SHARED LOCALSTORAGE ---
let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
let userBalance = parseFloat(localStorage.getItem('userBalance')) || 0;

// Read LIVE data uploaded from register.html
let pendingKYC = JSON.parse(localStorage.getItem('pendingKYC')) || [];

function saveSharedState() {
  localStorage.setItem('transactions', JSON.stringify(transactions));
  localStorage.setItem('userBalance', userBalance);
  localStorage.setItem('pendingKYC', JSON.stringify(pendingKYC));
}

function formatPHP(amount) {
  return '₱ ' + amount.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
}

// --- 2. ADMIN AUTHENTICATION ---
function handleAdminLogin(e) {
  e.preventDefault();
  const user = document.getElementById('admin-user').value;
  const pass = document.getElementById('admin-pass').value;
  
  if (user === 'admin@safetransfer.ph' && pass === 'admin123') {
    localStorage.setItem('isAdminLoggedIn', 'true');
    window.location.href = 'admin-dashboard.html';
  } else {
    alert("Unauthorized Access. Incorrect Admin Credentials.");
  }
}

function adminLogout() {
  localStorage.setItem('isAdminLoggedIn', 'false');
  window.location.href = 'admin-login.html';
}

// --- 3. UI NAVIGATION ---
function switchAdminTab(tabName) {
  ['overview', 'kyc', 'disputes'].forEach(tab => {
    document.getElementById('tab-' + tab).classList.remove('active');
    document.getElementById('view-' + tab).classList.add('hidden');
  });
  document.getElementById('tab-' + tabName).classList.add('active');
  document.getElementById('view-' + tabName).classList.remove('hidden');
}

// --- 4. RENDER DASHBOARD ---
function renderAdminDashboard() {
  const ledgerBody = document.getElementById('admin-ledger-body');
  const kycBody = document.getElementById('admin-kyc-body');
  const disputesBody = document.getElementById('admin-disputes-body');

  if (!ledgerBody) return; 

  // Render Ledger 
  ledgerBody.innerHTML = '';
  transactions.forEach(txn => {
    let statusColor = txn.status === 'Completed' ? '#4caf50' : (txn.status === 'Disputed' ? '#ff5252' : (txn.status === 'Refunded' ? '#2196f3' : '#ff9800'));
    ledgerBody.innerHTML += `
      <tr>
        <td style="font-family: monospace; color: #888;">#${txn.id}</td>
        <td>${txn.date}</td>
        <td>${txn.type}</td>
        <td style="font-weight: bold;">${formatPHP(txn.amount)}</td>
        <td style="color: ${statusColor}; font-weight: bold;">${txn.status.toUpperCase()}</td>
      </tr>
    `;
  });

  // Render KYC with Live Images
  kycBody.innerHTML = '';
  if (pendingKYC.length === 0) {
    kycBody.innerHTML = `<tr><td colspan="4" style="text-align: center; color: #888; padding: 2rem;">No pending KYC requests. Go to the main site and register an account to see it appear here.</td></tr>`;
  } else {
    pendingKYC.forEach(req => {
      // Pull the compressed image string
      const imageSource = req.imageData ? req.imageData : 'https://via.placeholder.com/150x100?text=No+Image';

      kycBody.innerHTML += `
        <tr>
          <td style="vertical-align: middle;"><strong>${req.name}</strong></td>
          <td style="vertical-align: middle;">${req.email}</td>
          <td style="color: #ff9800; text-align: center; vertical-align: middle;">
            ${req.idType}<br>
            <img src="${imageSource}" alt="ID Preview" style="width: 120px; height: 80px; object-fit: cover; border-radius: 5px; margin: 8px 0; border: 1px solid #444; cursor: pointer;" onclick="viewDocument('${req.id}')"><br>
            <a href="#" onclick="viewDocument('${req.id}'); return false;" style="color: #4caf50; text-decoration: underline; font-size: 0.85rem; cursor: pointer;">👁️ Click to Enlarge</a>
          </td>
          <td style="vertical-align: middle;">
            <button class="btn btn-resolve" style="padding: 5px 10px; width: auto; font-size: 0.8rem; margin-bottom: 5px;" onclick="approveKYC('${req.id}')">Approve</button><br>
            <button class="btn btn-danger" style="padding: 5px 10px; width: auto; font-size: 0.8rem;" onclick="rejectKYC('${req.id}')">Reject</button>
          </td>
        </tr>
      `;
    });
  }

  // Render Disputes
  disputesBody.innerHTML = '';
  const disputedTxns = transactions.filter(t => t.status === 'Disputed');
  
  if (disputedTxns.length === 0) {
    disputesBody.innerHTML = `<tr><td colspan="4" style="text-align: center; color: #888; padding: 2rem;">System Clear: No active disputes.</td></tr>`;
  } else {
    disputedTxns.forEach(txn => {
      disputesBody.innerHTML += `
        <tr>
          <td style="font-family: monospace; color: #888;">#${txn.id}</td>
          <td>User vs <strong>${txn.counterparty}</strong></td>
          <td style="font-weight: bold; color: #ff5252;">${formatPHP(txn.amount)}</td>
          <td>
            <button class="btn" style="padding: 5px 10px; width: auto; font-size: 0.8rem; background: #4caf50;" onclick="resolveDispute(${txn.id}, 'seller')">Release to Seller</button>
            <button class="btn btn-resolve" style="padding: 5px 10px; width: auto; font-size: 0.8rem; margin-left: 10px;" onclick="resolveDispute(${txn.id}, 'buyer')">Refund Buyer</button>
          </td>
        </tr>
      `;
    });
  }
}

// --- 5. ADMIN ACTIONS ---
function approveKYC(id) {
  pendingKYC = pendingKYC.filter(req => req.id.toString() !== id.toString());
  saveSharedState();
  localStorage.setItem('kycStatus', 'Approved'); 
  alert("User ID Verified & Approved. The user's account is fully active.");
  renderAdminDashboard();
}

function rejectKYC(id) {
  pendingKYC = pendingKYC.filter(req => req.id.toString() !== id.toString());
  saveSharedState();
  localStorage.setItem('kycStatus', 'Rejected'); 
  alert("User ID Rejected. The user will be notified to re-upload.");
  renderAdminDashboard();
}

function resolveDispute(txnId, winner) {
  const txnIndex = transactions.findIndex(t => t.id === txnId);
  if (txnIndex !== -1) {
    if (winner === 'seller') {
      transactions[txnIndex].status = 'Completed';
      alert(`Dispute Resolved.\n\nFunds have been permanently released to ${transactions[txnIndex].counterparty}.`);
    } else if (winner === 'buyer') {
      transactions[txnIndex].status = 'Refunded';
      userBalance += transactions[txnIndex].amount; 
      alert(`Dispute Resolved.\n\nThe locked amount of ${formatPHP(transactions[txnIndex].amount)} has been successfully refunded back to the User's Wallet.`);
    }
    saveSharedState();
    renderAdminDashboard();
  }
}

// --- 6. IMAGE VIEWER MODAL ---
function viewDocument(reqId) {
  let modal = document.getElementById('kyc-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'kyc-modal';
    modal.style.cssText = 'display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.9); z-index: 9999; justify-content: center; align-items: center; flex-direction: column;';
    modal.innerHTML = `
      <h3 style="color: #ff9800; margin-bottom: 15px; font-family: sans-serif;">User Identification Document</h3>
      <img id="kyc-modal-img" src="" style="max-width: 90%; max-height: 70vh; border-radius: 8px; box-shadow: 0 4px 20px rgba(0,0,0,0.5); margin-bottom: 20px;">
      <button onclick="document.getElementById('kyc-modal').style.display='none'" style="padding: 10px 20px; font-weight: bold; background: #333; color: white; border: 1px solid #555; border-radius: 5px; cursor: pointer;">Close Viewer</button>
    `;
    document.body.appendChild(modal);
  }

  const req = pendingKYC.find(r => r.id.toString() === reqId.toString());
  if (req) {
    const imageSource = req.imageData ? req.imageData : 'https://via.placeholder.com/600x400?text=No+Image+Provided';
    document.getElementById('kyc-modal-img').src = imageSource;
    modal.style.display = 'flex'; 
  }
}

// Initialize on Load
document.addEventListener('DOMContentLoaded', () => {
  if (window.location.pathname.includes('admin-dashboard') && localStorage.getItem('isAdminLoggedIn') !== 'true') {
    window.location.href = 'admin-login.html';
  }
  renderAdminDashboard();
});