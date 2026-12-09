
const STORAGE_KEY = "quotepilot_v2";

function dateFromNow(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().split("T")[0];
}

const sampleEstimates = [
  {
    id: 1,
    customer: "Michael Thompson",
    project: "Lawn renovation",
    amount: 3200,
    status: "Sent",
    followDate: dateFromNow(-1)
  },
  {
    id: 2,
    customer: "Sarah Williams",
    project: "Garden redesign",
    amount: 5400,
    status: "Accepted",
    followDate: dateFromNow(3)
  },
  {
    id: 3,
    customer: "James Anderson",
    project: "Mulching and planting",
    amount: 1850,
    status: "Sent",
    followDate: dateFromNow(0)
  },
  {
    id: 4,
    customer: "Emily Davis",
    project: "Irrigation installation",
    amount: 2700,
    status: "Accepted",
    followDate: dateFromNow(5)
  },
  {
    id: 5,
    customer: "Robert Miller",
    project: "Hedge trimming",
    amount: 950,
    status: "Sent",
    followDate: dateFromNow(4)
  }
];

let estimates = [];

try {
  const saved = localStorage.getItem(STORAGE_KEY);
  estimates = saved ? JSON.parse(saved) : sampleEstimates;
  if (!Array.isArray(estimates)) estimates = sampleEstimates;
} catch (error) {
  estimates = sampleEstimates;
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(estimates));
}

function money(value) {
  return Number(value || 0).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  });
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function getDueEstimates() {
  const today = dateFromNow(0);
  return estimates.filter(item =>
    item.status === "Sent" &&
    item.followDate &&
    item.followDate <= today
  );
}

function statusBadge(status) {
  const className = {
    Sent: "status-sent",
    Accepted: "status-accepted",
    Declined: "status-declined"
  }[status] || "status-sent";

  return `<span class="status ${className}">${escapeHTML(status)}</span>`;
}

function estimateAction(item) {
  const wonButton = item.status === "Sent"
    ? `<button class="small-btn" data-won="${item.id}">Mark won</button>`
    : "";

  return `
    ${wonButton}
    <button class="small-btn" data-delete="${item.id}">Delete</button>
  `;
}

function createRows(items, includeDate = false) {
  if (!items.length) {
    return `<tr><td colspan="${includeDate ? 6 : 5}">No estimates found.</td></tr>`;
  }

  return items.map(item => `
    <tr>
      <td>${escapeHTML(item.customer)}</td>
      <td>${escapeHTML(item.project)}</td>
      <td>${money(item.amount)}</td>
      ${includeDate ? `<td>${escapeHTML(item.followDate || "—")}</td>` : ""}
      <td>${statusBadge(item.status)}</td>
      <td>${estimateAction(item)}</td>
    </tr>
  `).join("");
}

function renderDashboard() {
  const open = estimates.filter(item => item.status === "Sent");
  const won = estimates.filter(item => item.status === "Accepted");
  const due = getDueEstimates();

  const openValue = open.reduce((sum, item) => sum + Number(item.amount), 0);
  const wonValue = won.reduce((sum, item) => sum + Number(item.amount), 0);

  document.getElementById("openCount").textContent = open.length;
  document.getElementById("followCount").textContent = due.length;
  document.getElementById("wonCount").textContent = won.length;
  document.getElementById("revenue").textContent = money(openValue);
  document.getElementById("wonRevenue").textContent = money(wonValue);
  document.getElementById("totalCount").textContent = estimates.length;

  const rate = estimates.length
    ? Math.round((won.length / estimates.length) * 100)
    : 0;

  document.getElementById("acceptedRate").textContent = rate + "%";
  document.getElementById("progressBar").style.width = rate + "%";

  const followUpList = document.getElementById("followUpList");

  if (!due.length) {
    followUpList.innerHTML =
      `<div class="empty-state">You're all caught up. No follow-ups are due.</div>`;
  } else {
    followUpList.innerHTML = due.map(item => `
      <div class="follow-item">
        <div>
          <div class="follow-name">${escapeHTML(item.customer)}</div>
          <div class="follow-project">${escapeHTML(item.project)}</div>
          <div class="follow-date">Due: ${escapeHTML(item.followDate)}</div>
        </div>
        <button class="small-btn" data-follow="${item.id}">View message</button>
      </div>
    `).join("");
  }

  const recent = [...estimates]
    .sort((a, b) => Number(b.id) - Number(a.id))
    .slice(0, 5);

  document.getElementById("estimateTable").innerHTML =
    createRows(recent);
}

function renderEstimates() {
  const search = (
    document.getElementById("estimateSearch").value || ""
  ).toLowerCase();

  const filtered = estimates.filter(item =>
    `${item.customer} ${item.project} ${item.status}`
      .toLowerCase()
      .includes(search)
  );

  document.getElementById("allEstimatesTable").innerHTML =
    createRows(filtered, true);
}

function renderCustomers() {
  const customers = {};

  estimates.forEach(item => {
    const name = item.customer.trim();

    if (!customers[name]) {
      customers[name] = {
        name,
        count: 0,
        total: 0,
        accepted: 0
      };
    }

    customers[name].count++;
    customers[name].total += Number(item.amount);

    if (item.status === "Accepted") {
      customers[name].accepted++;
    }
  });

  const list = Object.values(customers);

  document.getElementById("customerTable").innerHTML =
    list.length
      ? list.map(customer => `
          <tr>
            <td>${escapeHTML(customer.name)}</td>
            <td>${customer.count}</td>
            <td>${money(customer.total)}</td>
            <td>${customer.accepted}</td>
          </tr>
        `).join("")
      : `<tr><td colspan="4">No customers yet.</td></tr>`;
}

function render() {
  renderDashboard();
  renderEstimates();
  renderCustomers();
}

function navigate(page) {
  document.querySelectorAll(".page").forEach(section => {
    section.classList.add("hidden");
  });

  document.getElementById(page + "Page").classList.remove("hidden");

  document.querySelectorAll(".nav").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === page
    );
  });

  if (page === "estimates") renderEstimates();
  if (page === "customers") renderCustomers();
}

document.querySelectorAll(".nav").forEach(button => {
  button.addEventListener("click", () => {
    navigate(button.dataset.page);
  });
});

document.querySelectorAll("[data-goto]").forEach(button => {
  button.addEventListener("click", () => {
    navigate(button.dataset.goto);
  });
});

const modal = document.getElementById("modal");

function openModal() {
  modal.classList.remove("hidden");
}

function closeModal() {
  modal.classList.add("hidden");
}

document.getElementById("newEstimate").addEventListener("click", openModal);

document.querySelectorAll(".newEstimateButton").forEach(button => {
  button.addEventListener("click", openModal);
});

document.getElementById("cancelBtn").addEventListener("click", closeModal);
document.getElementById("closeModal").addEventListener("click", closeModal);

document.getElementById("saveBtn").addEventListener("click", () => {
  const customer = document.getElementById("customerInput").value.trim();
  const project = document.getElementById("projectInput").value.trim();
  const amount = Number(document.getElementById("amountInput").value);
  const followDate = document.getElementById("dateInput").value;

  if (!customer || !project || !amount || amount <= 0 || !followDate) {
    alert("Please complete every field with valid information.");
    return;
  }

  estimates.push({
    id: Date.now(),
    customer,
    project,
    amount,
    status: "Sent",
    followDate
  });

  save();
  render();
  closeModal();

  document.getElementById("customerInput").value = "";
  document.getElementById("projectInput").value = "";
  document.getElementById("amountInput").value = "";
  document.getElementById("dateInput").value = "";
});

document.getElementById("estimateSearch").addEventListener("input", renderEstimates);

document.addEventListener("click", event => {
  const deleteButton = event.target.closest("[data-delete]");

  if (deleteButton) {
    const id = Number(deleteButton.dataset.delete);
    const confirmed = confirm("Are you sure you want to delete this estimate?");

    if (confirmed) {
      estimates = estimates.filter(item => Number(item.id) !== id);
      save();
      render();
    }

    return;
  }

  const wonButton = event.target.closest("[data-won]");

  if (wonButton) {
    const id = Number(wonButton.dataset.won);
    const estimate = estimates.find(item => Number(item.id) === id);

    if (estimate) {
      estimate.status = "Accepted";
      save();
      render();
    }
  }

  const followButton = event.target.closest("[data-follow]");

  if (followButton) {
    const id = Number(followButton.dataset.follow);
    const estimate = estimates.find(item => Number(item.id) === id);

    if (estimate) {
      document.getElementById("followMessage").textContent =
        `Hi ${estimate.customer}, I wanted to follow up on the estimate for ${estimate.project}. Please let me know if you have any questions or would like to move forward. Thank you!`;

      document.getElementById("followModal").classList.remove("hidden");
    }
  }
});

function closeFollowModal() {
  document.getElementById("followModal").classList.add("hidden");
}

document.getElementById("closeFollow").addEventListener("click", closeFollowModal);
document.getElementById("closeFollowBtn").addEventListener("click", closeFollowModal);

document.getElementById("copyMessage").addEventListener("click", async () => {
  const message = document.getElementById("followMessage").textContent;

  try {
    await navigator.clipboard.writeText(message);
    document.getElementById("copyMessage").textContent = "Copied!";
  } catch (error) {
    document.getElementById("copyMessage").textContent = "Copy unavailable";
  }
});

render();
