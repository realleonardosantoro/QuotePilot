/* QuotePilot — landscaping business management
   Front-end prototype. Records are saved in this browser using localStorage.
   This does not yet provide user accounts, cloud sync, or online payments. */

const STORAGE_KEY = "quotepilot_v2";
const KEYS = {
  customers: "quotepilot_customers_v1",
  events: "quotepilot_events_v1",
  jobs: "quotepilot_jobs_v1",
  invoices: "quotepilot_invoices_v1",
  services: "quotepilot_services_v1",
  settings: "quotepilot_settings_v1"
};

function dateFromNow(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().split("T")[0];
}

function loadArray(key, fallback = []) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return Array.isArray(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

function loadObject(key, fallback = {}) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value && typeof value === "object" && !Array.isArray(value)
      ? value
      : fallback;
  } catch {
    return fallback;
  }
}

function store(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    alert("Your browser could not save this record. Check available storage.");
  }
}

const sampleEstimates = [
  { id: 1, customer: "Michael Thompson", project: "Lawn renovation", amount: 3200, status: "Sent", followDate: dateFromNow(-1) },
  { id: 2, customer: "Sarah Williams", project: "Garden redesign", amount: 5400, status: "Accepted", followDate: dateFromNow(3) },
  { id: 3, customer: "James Anderson", project: "Mulching and planting", amount: 1850, status: "Sent", followDate: dateFromNow(0) },
  { id: 4, customer: "Emily Davis", project: "Irrigation installation", amount: 2700, status: "Accepted", followDate: dateFromNow(5) },
  { id: 5, customer: "Robert Miller", project: "Hedge trimming", amount: 950, status: "Sent", followDate: dateFromNow(4) }
];

let estimates = loadArray(STORAGE_KEY, sampleEstimates);
if (!localStorage.getItem(STORAGE_KEY)) store(STORAGE_KEY, estimates);

let customers = loadArray(KEYS.customers);
let events = loadArray(KEYS.events);
let jobs = loadArray(KEYS.jobs);
let invoices = loadArray(KEYS.invoices);
let services = loadArray(KEYS.services);
let settings = loadObject(KEYS.settings, {
  businessName: "Northline Landscaping",
  businessIndustry: "Landscaping & Outdoor Services",
  businessEmail: "",
  businessPhone: "",
  businessAddress: "",
  businessWebsite: "",
  brandLogo: "",
  brandColor: "#8b7cf6",
  defaultValidity: 30,
  defaultTerms: "Due upon receipt",
  defaultCurrency: "USD",
  followNotifications: true,
  jobNotifications: true,
  invoiceNotifications: true,
  appearanceMode: "dark"
});

const $ = id => document.getElementById(id);
const money = value => Number(value || 0).toLocaleString("en-US", {
  style: "currency",
  currency: settings.defaultCurrency || "USD",
  maximumFractionDigits: 0
});

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function persistEstimates() { store(STORAGE_KEY, estimates); }
function persistCustomers() { store(KEYS.customers, customers); }
function persistEvents() { store(KEYS.events, events); }
function persistJobs() { store(KEYS.jobs, jobs); }
function persistInvoices() { store(KEYS.invoices, invoices); }
function persistServices() { store(KEYS.services, services); }
function persistSettings() { store(KEYS.settings, settings); }

function emptyRow(columns, message) {
  return `<tr><td colspan="${columns}" class="empty-state">${escapeHTML(message)}</td></tr>`;
}

function statusBadge(status) {
  const classes = {
    Sent: "status-sent",
    Accepted: "status-accepted",
    Declined: "status-declined",
    Upcoming: "status-sent",
    Active: "status-accepted",
    Completed: "status-accepted",
    Unpaid: "status-sent",
    Paid: "status-accepted"
  };
  return `<span class="status ${classes[status] || "status-sent"}">${escapeHTML(status)}</span>`;
}

function getDueEstimates() {
  const today = dateFromNow(0);
  return estimates.filter(item =>
    item.status === "Sent" && item.followDate && item.followDate <= today
  );
}

function estimateActions(item) {
  const won = item.status === "Sent"
    ? `<button class="small-btn" data-estimate-status="${item.id}" data-status="Accepted">Mark won</button>`
    : "";
  const declined = item.status === "Sent"
    ? `<button class="small-btn" data-estimate-status="${item.id}" data-status="Declined">Decline</button>`
    : "";
  return `${won} ${declined} <button class="small-btn" data-delete-estimate="${item.id}">Delete</button>`;
}

function createEstimateRows(items, includeDate = false) {
  if (!items.length) return emptyRow(includeDate ? 6 : 5, "No estimates found.");
  return items.map(item => `
    <tr>
      <td>${escapeHTML(item.customer)}</td>
      <td>${escapeHTML(item.project)}</td>
      <td>${money(item.amount)}</td>
      ${includeDate ? `<td>${escapeHTML(item.followDate || "—")}</td>` : ""}
      <td>${statusBadge(item.status)}</td>
      <td>${estimateActions(item)}</td>
    </tr>
  `).join("");
}

function renderDashboard() {
  const open = estimates.filter(item => item.status === "Sent");
  const won = estimates.filter(item => item.status === "Accepted");
  const due = getDueEstimates();
  const openValue = open.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const wonValue = won.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const rate = estimates.length ? Math.round(won.length / estimates.length * 100) : 0;

  if ($("openCount")) $("openCount").textContent = open.length;
  if ($("followCount")) $("followCount").textContent = due.length;
  if ($("wonCount")) $("wonCount").textContent = won.length;
  if ($("revenue")) $("revenue").textContent = money(openValue);
  if ($("wonRevenue")) $("wonRevenue").textContent = money(wonValue);
  if ($("totalCount")) $("totalCount").textContent = estimates.length;
  if ($("acceptedRate")) $("acceptedRate").textContent = `${rate}%`;
  if ($("progressBar")) $("progressBar").style.width = `${rate}%`;

  if ($("followUpList")) {
    $("followUpList").innerHTML = due.length ? due.map(item => `
      <div class="follow-item">
        <div>
          <div class="follow-name">${escapeHTML(item.customer)}</div>
          <div class="follow-project">${escapeHTML(item.project)}</div>
          <div class="follow-date">Due: ${escapeHTML(item.followDate)}</div>
        </div>
        <button class="small-btn" data-follow="${item.id}">View message</button>
      </div>
    `).join("") : `<div class="empty-state">You're all caught up. No follow-ups are due.</div>`;
  }

  const recent = [...estimates].sort((a, b) => Number(b.id) - Number(a.id)).slice(0, 5);
  if ($("estimateTable")) $("estimateTable").innerHTML = createEstimateRows(recent);
}

function renderEstimates() {
  if (!$("allEstimatesTable")) return;
  const search = ($("estimateSearch")?.value || "").toLowerCase();
  const filtered = estimates.filter(item =>
    `${item.customer} ${item.project} ${item.status}`.toLowerCase().includes(search)
  );
  $("allEstimatesTable").innerHTML = createEstimateRows(filtered, true);
}

function combinedCustomers() {
  const map = new Map();
  customers.forEach(customer => {
    const key = customer.name.trim().toLowerCase();
    if (key) map.set(key, { ...customer, name: customer.name, count: 0, total: 0, accepted: 0 });
  });
  estimates.forEach(item => {
    const key = item.customer.trim().toLowerCase();
    if (!map.has(key)) map.set(key, {
      id: `estimate-customer-${key}`, name: item.customer, email: "", phone: "", address: "",
      count: 0, total: 0, accepted: 0
    });
    const customer = map.get(key);
    customer.count += 1;
    customer.total += Number(item.amount || 0);
    if (item.status === "Accepted") customer.accepted += 1;
  });
  return [...map.values()];
}

function renderCustomers() {
  if (!$("customerTable")) return;
  const search = ($("customerSearch")?.value || "").toLowerCase();
  const list = combinedCustomers().filter(customer =>
    `${customer.name} ${customer.email || ""} ${customer.phone || ""}`.toLowerCase().includes(search)
  );
  $("customerTable").innerHTML = list.length ? list.map(customer => `
    <tr>
      <td>
        <strong>${escapeHTML(customer.name)}</strong>
        ${customer.email ? `<div class="muted">${escapeHTML(customer.email)}</div>` : ""}
        ${customer.phone ? `<div class="muted">${escapeHTML(customer.phone)}</div>` : ""}
      </td>
      <td>${customer.count}</td>
      <td>${money(customer.total)}</td>
      <td>${customer.accepted}</td>
    </tr>
  `).join("") : emptyRow(4, "No customers found.");
}
function renderJobs() {
  const upcoming = jobs.filter(job => job.status === "Upcoming").length;
  const active = jobs.filter(job => job.status === "Active").length;
  const completed = jobs.filter(job => job.status === "Completed").length;

  if ($("upcomingJobs")) $("upcomingJobs").textContent = upcoming;
  if ($("activeJobs")) $("activeJobs").textContent = active;
  if ($("completedJobs")) $("completedJobs").textContent = completed;
  if (!$("jobsTable")) return;

  $("jobsTable").innerHTML = jobs.length ? [...jobs]
    .sort((a, b) => (a.startDate || "").localeCompare(b.startDate || ""))
    .map(job => `
      <tr>
        <td>${escapeHTML(job.name)}</td>
        <td>${escapeHTML(job.customer)}</td>
        <td>${escapeHTML(job.startDate || "—")}</td>
        <td>
          <select class="table-select" data-job-status="${job.id}" aria-label="Update job status">
            ${["Upcoming", "Active", "Completed"].map(status =>
              `<option value="${status}" ${job.status === status ? "selected" : ""}>${status}</option>`
            ).join("")}
          </select>
        </td>
        <td>${money(job.amount)}</td>
        <td><button class="small-btn" data-delete-job="${job.id}">Delete</button></td>
      </tr>
    `).join("") : emptyRow(6, "No jobs added yet.");
}

function renderInvoices() {
  const total = invoices.reduce((sum, invoice) => sum + Number(invoice.amount || 0), 0);
  const paid = invoices.filter(invoice => invoice.status === "Paid")
    .reduce((sum, invoice) => sum + Number(invoice.amount || 0), 0);

  if ($("totalInvoiced")) $("totalInvoiced").textContent = money(total);
  if ($("outstandingInvoices")) $("outstandingInvoices").textContent = money(total - paid);
  if ($("paidInvoices")) $("paidInvoices").textContent = money(paid);
  if (!$("invoicesTable")) return;

  $("invoicesTable").innerHTML = invoices.length ? [...invoices]
    .sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || ""))
    .map(invoice => `
      <tr>
        <td>${escapeHTML(invoice.number)}</td>
        <td>${escapeHTML(invoice.customer)}</td>
        <td>${escapeHTML(invoice.dueDate || "—")}</td>
        <td>${money(invoice.amount)}</td>
        <td>${statusBadge(invoice.status)}</td>
        <td>
          <button class="small-btn" data-invoice-status="${invoice.id}" data-status="${invoice.status === "Paid" ? "Unpaid" : "Paid"}">
            Mark ${invoice.status === "Paid" ? "unpaid" : "paid"}
          </button>
          <button class="small-btn" data-delete-invoice="${invoice.id}">Delete</button>
        </td>
      </tr>
    `).join("") : emptyRow(6, "No invoices added yet.");
}

function renderServices() {
  if (!$("servicesTable")) return;

  $("servicesTable").innerHTML = services.length ? services.map(service => `
    <tr>
      <td>${escapeHTML(service.name)}</td>
      <td>${escapeHTML(service.description || "—")}</td>
      <td>${money(service.price)}</td>
      <td><button class="small-btn" data-delete-service="${service.id}">Delete</button></td>
    </tr>
  `).join("") : emptyRow(4, "No services added yet.");
}

function renderCalendar() {
  if (!$("calendarEvents")) return;

  const sorted = [...events].sort((a, b) =>
    `${a.date || ""} ${a.time || ""}`.localeCompare(`${b.date || ""} ${b.time || ""}`)
  );

  $("calendarEvents").innerHTML = sorted.length ? sorted.map(event => `
    <div class="follow-item">
      <div>
        <div class="follow-name">${escapeHTML(event.title)}</div>
        <div class="follow-project">${escapeHTML(event.date || "No date")} ${event.time ? `at ${escapeHTML(event.time)}` : ""}</div>
        ${event.notes ? `<div class="follow-date">${escapeHTML(event.notes)}</div>` : ""}
      </div>
      <button class="small-btn" data-delete-event="${event.id}">Delete</button>
    </div>
  `).join("") : `<div class="empty-state">No scheduled events yet.</div>`;
}

function renderReports() {
  const accepted = estimates.filter(item => item.status === "Accepted");
  const open = estimates.filter(item => item.status === "Sent");

  const acceptedValue = accepted.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const pipeline = open.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const rate = estimates.length ? Math.round(accepted.length / estimates.length * 100) : 0;

  const fields = {
    reportEstimates: estimates.length,
    reportRevenue: money(acceptedValue),
    reportRate: `${rate}%`,
    reportPipeline: money(pipeline),
    reportWon: money(acceptedValue),
    reportCustomers: combinedCustomers().length
  };

  Object.entries(fields).forEach(([id, value]) => {
    if ($(id)) $(id).textContent = value;
  });
}

function renderBusinessName() {
  const name = settings.businessName || "QuotePilot";
  const profile = document.querySelector(".profile-info strong");

  if (profile) profile.textContent = name;

  const avatar = document.querySelector(".profile-avatar");

  if (avatar) {
    avatar.textContent = name.split(/\s+/).slice(0, 2)
      .map(word => word[0]).join("").toUpperCase();
  }
}

function render() {
  renderDashboard();
  renderEstimates();
  renderCustomers();
  renderJobs();
  renderInvoices();
  renderServices();
  renderCalendar();
  renderReports();
  renderBusinessName();
}

function navigate(page) {
  const target = $(`${page}Page`);
  if (!target) return;

  document.querySelectorAll(".page").forEach(section => {
    section.classList.add("hidden");
  });

  target.classList.remove("hidden");

  document.querySelectorAll(".nav").forEach(button => {
    button.classList.toggle("active", button.dataset.page === page);
  });

  render();
}

function openModal(id) {
  const modal = $(id);
  if (modal) modal.classList.remove("hidden");
}

function closeModal(id) {
  const modal = $(id);
  if (modal) modal.classList.add("hidden");
}

function clearFields(ids) {
  ids.forEach(id => {
    const field = $(id);
    if (field) field.value = "";
  });
}

function value(id) {
  return $(id)?.value.trim() || "";
}

function numberValue(id) {
  return Number($(id)?.value || 0);
}

/* Navigation and modal controls */
document.querySelectorAll(".nav").forEach(button => {
  button.addEventListener("click", () => navigate(button.dataset.page));
});

document.querySelectorAll("[data-goto]").forEach(button => {
  button.addEventListener("click", () => navigate(button.dataset.goto));
});

document.getElementById("newEstimate")?.addEventListener("click", () => openModal("modal"));

document.querySelectorAll(".newEstimateButton").forEach(button =>
  button.addEventListener("click", () => openModal("modal"))
);

$("cancelBtn")?.addEventListener("click", () => closeModal("modal"));
$("closeModal")?.addEventListener("click", () => closeModal("modal"));

document.querySelectorAll("[data-open]").forEach(button => {
  button.addEventListener("click", () => openModal(button.dataset.open));
});

document.querySelectorAll("[data-close]").forEach(button => {
  button.addEventListener("click", () => closeModal(button.dataset.close));
});

document.querySelectorAll(".modal").forEach(modal => {
  modal.addEventListener("click", event => {
    if (event.target === modal) modal.classList.add("hidden");
  });
});

/* Estimates */
$("saveBtn")?.addEventListener("click", () => {
  const customer = value("customerInput");
  const project = value("projectInput");
  const amount = numberValue("amountInput");
  const followDate = value("dateInput");

  if (!customer || !project || amount <= 0 || !followDate) {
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

  persistEstimates();
  render();
  closeModal("modal");

  clearFields(["customerInput", "projectInput", "amountInput", "dateInput"]);
});

$("estimateSearch")?.addEventListener("input", renderEstimates);

function showFollowUp(id) {
  const estimate = estimates.find(item => Number(item.id) === Number(id));
  if (!estimate) return;

  $("followMessage").textContent =
    `Hi ${estimate.customer}, I wanted to follow up on the estimate for ${estimate.project}. Please let me know if you have any questions or would like to move forward. Thank you!`;

  openModal("followModal");
}

function closeFollowModal() {
  closeModal("followModal");
}

$("closeFollow")?.addEventListener("click", closeFollowModal);
$("closeFollowBtn")?.addEventListener("click", closeFollowModal);

$("copyMessage")?.addEventListener("click", async () => {
  const message = $("followMessage")?.textContent || "";

  try {
    await navigator.clipboard.writeText(message);
    $("copyMessage").textContent = "Copied!";
  } catch {
    $("copyMessage").textContent = "Copy unavailable";
  }
});

$("saveCustomer")?.addEventListener("click", () => {
  const name = value("newCustomerName");

  if (!name) return alert("Enter a customer name.");

  customers.push({
    id: Date.now(),
    name,
    email: value("newCustomerEmail"),
    phone: value("newCustomerPhone"),
    address: value("newCustomerAddress")
  });

  persistCustomers();
  render();
  closeModal("customerModal");

  clearFields([
    "newCustomerName",
    "newCustomerEmail",
    "newCustomerPhone",
    "newCustomerAddress"
  ]);
});

$("customerSearch")?.addEventListener("input", renderCustomers);
/* Calendar events */
$("saveEvent")?.addEventListener("click", () => {
  const title = value("eventTitle");
  const date = value("eventDate");

  if (!title || !date) return alert("Enter an event title and date.");

  events.push({
    id: Date.now(),
    title,
    date,
    time: value("eventTime"),
    notes: value("eventNotes")
  });

  persistEvents();
  render();
  closeModal("eventModal");

  clearFields(["eventTitle", "eventDate", "eventTime", "eventNotes"]);
});

/* Jobs */
$("saveJob")?.addEventListener("click", () => {
  const name = value("jobName");
  const customer = value("jobCustomer");
  const startDate = value("jobDate");
  const amount = numberValue("jobAmount");

  if (!name || !customer || !startDate || amount < 0) {
    return alert("Complete the job name, customer, date, and a valid amount.");
  }

  jobs.push({
    id: Date.now(),
    name,
    customer,
    startDate,
    amount,
    status: value("jobStatus") || "Upcoming"
  });

  persistJobs();
  render();
  closeModal("jobModal");

  clearFields(["jobName", "jobCustomer", "jobDate", "jobAmount"]);

  if ($("jobStatus")) $("jobStatus").value = "Upcoming";
});

/* Invoices */
$("saveInvoice")?.addEventListener("click", () => {
  const customer = value("invoiceCustomer");
  const dueDate = value("invoiceDate");
  const amount = numberValue("invoiceAmount");

  if (!customer || !dueDate || amount <= 0) {
    return alert("Enter a customer, due date, and amount greater than zero.");
  }

  invoices.push({
    id: Date.now(),
    number: `INV-${String(invoices.length + 1).padStart(4, "0")}`,
    customer,
    dueDate,
    amount,
    status: value("invoiceStatus") || "Unpaid"
  });

  persistInvoices();
  render();
  closeModal("invoiceModal");

  clearFields(["invoiceCustomer", "invoiceDate", "invoiceAmount"]);

  if ($("invoiceStatus")) $("invoiceStatus").value = "Unpaid";
});

/* Services */
$("saveService")?.addEventListener("click", () => {
  const name = value("serviceName");
  const description = value("serviceDescription");
  const price = numberValue("servicePrice");

  if (!name || price < 0) {
    return alert("Enter a service name and valid starting price.");
  }

  services.push({
    id: Date.now(),
    name,
    description,
    price
  });

  persistServices();
  render();
  closeModal("serviceModal");

  clearFields(["serviceName", "serviceDescription", "servicePrice"]);
});

/* Settings */
function populateSettings() {
  const ids = [
    "businessName",
    "businessIndustry",
    "businessEmail",
    "businessPhone",
    "businessAddress",
    "businessWebsite",
    "brandLogo",
    "brandColor",
    "defaultValidity",
    "defaultTerms",
    "defaultCurrency",
    "appearanceMode"
  ];

  ids.forEach(id => {
    if ($(id) && settings[id] !== undefined) {
      $(id).value = settings[id];
    }
  });

  [
    "followNotifications",
    "jobNotifications",
    "invoiceNotifications"
  ].forEach(id => {
    if ($(id) && settings[id] !== undefined) {
      $(id).checked = Boolean(settings[id]);
    }
  });

  applyAppearance();
}

function applyAppearance() {
  if (settings.brandColor) {
    document.documentElement.style.setProperty("--accent", settings.brandColor);
  }

  // Light/system appearance options are saved, but this prototype's stylesheet is designed for dark mode.
  if (settings.appearanceMode === "light") {
    document.documentElement.dataset.theme = "light";
  } else {
    delete document.documentElement.dataset.theme;
  }
}

$("saveSettings")?.addEventListener("click", () => {
  [
    "businessName",
    "businessIndustry",
    "businessEmail",
    "businessPhone",
    "businessAddress",
    "businessWebsite",
    "brandLogo",
    "brandColor",
    "defaultValidity",
    "defaultTerms",
    "defaultCurrency",
    "appearanceMode"
  ].forEach(id => {
    if ($(id)) settings[id] = $(id).value;
  });

  [
    "followNotifications",
    "jobNotifications",
    "invoiceNotifications"
  ].forEach(id => {
    if ($(id)) settings[id] = $(id).checked;
  });

  settings.defaultValidity = Math.max(
    1,
    Number(settings.defaultValidity) || 30
  );

  persistSettings();
  applyAppearance();
  render();

  alert("Settings saved in this browser.");
});

/* Delegated actions for rows rendered dynamically */
document.addEventListener("click", event => {
  const target = event.target;

  const deleteEstimate = target.closest("[data-delete-estimate]");

  if (deleteEstimate) {
    const id = Number(deleteEstimate.dataset.deleteEstimate);

    if (confirm("Delete this estimate? This cannot be undone.")) {
      estimates = estimates.filter(item => Number(item.id) !== id);
      persistEstimates();
      render();
    }

    return;
  }

  const estimateStatus = target.closest("[data-estimate-status]");

  if (estimateStatus) {
    const item = estimates.find(entry =>
      Number(entry.id) === Number(estimateStatus.dataset.estimateStatus)
    );

    if (item) {
      item.status = estimateStatus.dataset.status;
      persistEstimates();
      render();
    }

    return;
  }

  const follow = target.closest("[data-follow]");

  if (follow) {
    showFollowUp(follow.dataset.follow);
    return;
  }

  const deleteJob = target.closest("[data-delete-job]");

  if (deleteJob) {
    if (confirm("Delete this job?")) {
      jobs = jobs.filter(item =>
        Number(item.id) !== Number(deleteJob.dataset.deleteJob)
      );

      persistJobs();
      render();
    }

    return;
  }

  const deleteInvoice = target.closest("[data-delete-invoice]");

  if (deleteInvoice) {
    if (confirm("Delete this invoice?")) {
      invoices = invoices.filter(item =>
        Number(item.id) !== Number(deleteInvoice.dataset.deleteInvoice)
      );

      persistInvoices();
      render();
    }

    return;
  }

  const invoiceStatus = target.closest("[data-invoice-status]");

  if (invoiceStatus) {
    const invoice = invoices.find(item =>
      Number(item.id) === Number(invoiceStatus.dataset.invoiceStatus)
    );

    if (invoice) {
      invoice.status = invoiceStatus.dataset.status;
      persistInvoices();
      render();
    }

    return;
  }

  const deleteService = target.closest("[data-delete-service]");

  if (deleteService) {
    if (confirm("Delete this service?")) {
      services = services.filter(item =>
        Number(item.id) !== Number(deleteService.dataset.deleteService)
      );

      persistServices();
      render();
    }

    return;
  }

  const deleteEvent = target.closest("[data-delete-event]");

  if (deleteEvent) {
    if (confirm("Delete this event?")) {
      events = events.filter(item =>
        Number(item.id) !== Number(deleteEvent.dataset.deleteEvent)
      );

      persistEvents();
      render();
    }
  }
});

document.addEventListener("change", event => {
  const select = event.target.closest("[data-job-status]");
  if (!select) return;

  const job = jobs.find(item =>
    Number(item.id) === Number(select.dataset.jobStatus)
  );

  if (job) {
    job.status = select.value;
    persistJobs();
    render();
  }
});

/* Initial page setup */
populateSettings();
render();
