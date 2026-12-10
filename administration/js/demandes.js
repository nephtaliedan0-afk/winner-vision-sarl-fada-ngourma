
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

import {
  SUPABASE_URL,
  SUPABASE_ANON_KEY
} from "./config.js";

const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);

const requestsList = document.getElementById("requests-list");
const requestsMessage = document.getElementById("requests-message");

const totalRequests = document.getElementById("total-requests");
const newRequests = document.getElementById("new-requests");
const progressRequests = document.getElementById("progress-requests");
const doneRequests = document.getElementById("done-requests");

const statusFilter = document.getElementById("status-filter");
const searchInput = document.getElementById("search-requests");
const refreshButton = document.getElementById("refresh-button");
const logoutButton = document.getElementById("logout-button");

let allRequests = [];

const statusLabels = {
  nouvelle: "Nouvelle",
  en_cours: "En cours",
  traitee: "Traitée"
};

function showMessage(message, type = "") {
  requestsMessage.textContent = message;
  requestsMessage.className = type;
}

function formatDate(dateValue) {
  if (!dateValue) return "Date inconnue";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return "Date inconnue";
  }

  return date.toLocaleString("fr-FR", {
    dateStyle: "long",
    timeStyle: "short"
  });
}

function createElement(tag, className, text) {
  const element = document.createElement(tag);

  if (className) {
    element.className = className;
  }

  if (text !== undefined) {
    element.textContent = text;
  }

  return element;
}

function updateStatistics() {
  totalRequests.textContent = allRequests.length;

  newRequests.textContent = allRequests.filter(
    request => request.status === "nouvelle"
  ).length;

  progressRequests.textContent = allRequests.filter(
    request => request.status === "en_cours"
  ).length;

  doneRequests.textContent = allRequests.filter(
    request => request.status === "traitee"
  ).length;
}

/**
 * Créer une carte de demande
 */
function createRequestCard(request) {
  const card = createElement("article", "request-card");

  // En-tête
  const header = createElement("div", "request-header");
  const heading = createElement("div");

  const subject = createElement(
    "h3",
    "request-subject",
    request.subject || "Sans objet"
  );

  const date = createElement(
    "p",
    "request-date",
    `Reçue le ${formatDate(request.created_at)}`
  );

  heading.append(subject, date);

  const badge = createElement(
    "span",
    `request-status ${request.status}`,
    statusLabels[request.status] || "Statut inconnu"
  );

  header.append(heading, badge);

  // Coordonnées du client
  const contact = createElement("div", "request-contact");

  const name = createElement(
    "span",
    "",
    `Client : ${request.name || "Non renseigné"}`
  );

  const email = createElement("a");
  email.href = `mailto:${request.email}`;
  email.textContent = request.email || "E-mail non renseigné";

  contact.append(name, email);

  // Téléphone
  const phoneContainer = createElement("div", "request-phone");

  const phoneLabel = createElement(
    "span",
    "",
    "Téléphone : "
  );

  if (request.phone && request.phone.trim()) {
    const phone = createElement("a");

    const phoneNumber = request.phone.trim();
    const cleanNumber = phoneNumber.replace(/[^\d+]/g, "");

    phone.href = `tel:${cleanNumber}`;
    phone.textContent = phoneNumber;

    phoneContainer.append(phoneLabel, phone);
  } else {
    phoneContainer.append(
      phoneLabel,
      createElement("span", "", "Non renseigné")
    );
  }

  // Message
  const message = createElement(
    "div",
    "request-message",
    request.message || "Aucun contenu."
  );

  // Modification du statut
  const footer = createElement("div", "request-footer");

  const label = createElement(
    "label",
    "",
    "État de la demande"
  );

  const statusSelect = document.createElement("select");
  statusSelect.className = "request-status-select";
  statusSelect.dataset.id = request.id;

  statusSelect.setAttribute(
    "aria-label",
    "Modifier le statut de la demande"
  );

  for (const [value, text] of Object.entries(statusLabels)) {
    const option = document.createElement("option");

    option.value = value;
    option.textContent = text;
    option.selected = request.status === value;

    statusSelect.appendChild(option);
  }

  label.htmlFor = `status-${request.id}`;
  statusSelect.id = `status-${request.id}`;

  footer.append(label, statusSelect);

  card.append(
    header,
    contact,
    phoneContainer,
    message,
    footer
  );

  return card;
}

/**
 * Afficher les demandes selon les filtres
 */
function renderRequests() {
  requestsList.replaceChildren();

  const selectedStatus = statusFilter.value;
  const search = searchInput.value.trim().toLowerCase();

  const filteredRequests = allRequests.filter(request => {
    const matchesStatus =
      selectedStatus === "toutes" ||
      request.status === selectedStatus;

    const searchableText = [
      request.name,
      request.email,
      request.phone,
      request.subject,
      request.message
    ].join(" ").toLowerCase();

    const matchesSearch = searchableText.includes(search);

    return matchesStatus && matchesSearch;
  });

  if (filteredRequests.length === 0) {
    const empty = createElement(
      "p",
      "empty-message",
      allRequests.length === 0
        ? "Aucune demande client enregistrée pour le moment."
        : "Aucune demande ne correspond à votre recherche."
    );

    requestsList.appendChild(empty);
    return;
  }

  for (const request of filteredRequests) {
    requestsList.appendChild(createRequestCard(request));
  }
}

/**
 * Charger les demandes depuis Supabase
 */
async function loadRequests() {
  refreshButton.disabled = true;
  refreshButton.textContent = "Chargement...";

  showMessage("Chargement des demandes...");

  try {
    const { data, error } = await supabase
      .from("contact_requests")
      .select(
        "id, name, email, phone, subject, message, status, created_at"
      )
      .order("created_at", { ascending: false });

    if (error) {
      throw error;
    }

    allRequests = data || [];

    updateStatistics();
    renderRequests();

    showMessage(
      `${allRequests.length} demande(s) chargée(s).`,
      "success"
    );

  } catch (error) {
    console.error("Erreur de chargement des demandes :", error);

    showMessage(
      "Impossible de charger les demandes. Vérifiez la connexion et les autorisations Supabase.",
      "error"
    );

    requestsList.replaceChildren();

    requestsList.appendChild(
      createElement(
        "p",
        "empty-message",
        "Le chargement des demandes a échoué."
      )
    );

  } finally {
    refreshButton.disabled = false;
    refreshButton.textContent = "Actualiser";
  }
}

/**
 * Modifier le statut d'une demande
 */
requestsList.addEventListener("change", async event => {
  const select = event.target.closest(
    ".request-status-select"
  );

  if (!select) return;

  const requestId = select.dataset.id;
  const newStatus = select.value;

  const request = allRequests.find(
    item => String(item.id) === String(requestId)
  );

  if (!request) return;

  const oldStatus = request.status;

  select.disabled = true;
  showMessage("Mise à jour du statut...");

  try {
    const { error } = await supabase
      .from("contact_requests")
      .update({ status: newStatus })
      .eq("id", requestId);

    if (error) {
      throw error;
    }

    request.status = newStatus;

    updateStatistics();
    renderRequests();

    showMessage(
      "Le statut de la demande a été mis à jour.",
      "success"
    );

  } catch (error) {
    console.error("Erreur de mise à jour :", error);

    select.value = oldStatus;

    showMessage(
      "Impossible de modifier le statut. Vérifiez les autorisations Supabase.",
      "error"
    );

    select.disabled = false;
  }
});

/**
 * Filtres
 */
statusFilter.addEventListener("change", renderRequests);
searchInput.addEventListener("input", renderRequests);

/**
 * Actualisation
 */
refreshButton.addEventListener("click", loadRequests);

/**
 * Déconnexion
 */
logoutButton.addEventListener("click", async () => {
  logoutButton.disabled = true;
  logoutButton.textContent = "Déconnexion...";

  try {
    const { error } = await supabase.auth.signOut();

    if (error) {
      throw error;
    }

    window.location.replace("index.html");

  } catch (error) {
    console.error("Erreur de déconnexion :", error);

    alert("La déconnexion a échoué. Réessaie.");

    logoutButton.disabled = false;
    logoutButton.textContent = "Déconnexion";
  }
});

/**
 * Protection de la page
 */
async function initializeRequestsPage() {
  try {
    const { data: sessionData, error: sessionError } =
      await supabase.auth.getSession();

    if (sessionError || !sessionData.session) {
      window.location.replace("index.html");
      return;
    }

    const { data: userData, error: userError } =
      await supabase.auth.getUser();

    if (userError || !userData.user) {
      await supabase.auth.signOut();
      window.location.replace("index.html");
      return;
    }

    const { data: admin, error: adminError } = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", userData.user.id)
      .maybeSingle();

    if (adminError || !admin) {
      await supabase.auth.signOut();
      window.location.replace("index.html");
      return;
    }

    document.body.classList.add("admin-authorized");

    await loadRequests();

  } catch (error) {
    console.error("Erreur de sécurité :", error);
    await supabase.auth.signOut();
    window.location.replace("index.html");
  }
}

initializeRequestsPage();