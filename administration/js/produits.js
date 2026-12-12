
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const BUCKET_NAME = "products-images";
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const form = document.getElementById("product-form");
const productIdInput = document.getElementById("product-id");
const nameInput = document.getElementById("name");
const categoryInput = document.getElementById("category");
const categorySuggestions = document.getElementById("category-suggestions");
const priceInput = document.getElementById("price");
const priceLabelInput = document.getElementById("price-label");
const stockQuantityInput = document.getElementById("stock-quantity");
const showAvailabilityInput = document.getElementById("show-availability");
const imageInput = document.getElementById("product-image");
const imagePreview = document.getElementById("image-preview");
const imageFilename = document.getElementById("image-filename");
const descriptionInput = document.getElementById("description");
const activeInput = document.getElementById("active");

const saveButton = document.getElementById("save-button");
const cancelButton = document.getElementById("cancel-button");
const logoutButton = document.getElementById("logout-button");
const message = document.getElementById("product-message");
const productsList = document.getElementById("products-list");

let currentImageUrl = null;
let previewObjectUrl = null;

function showMessage(text, type = "error") {
  message.textContent = text;
  message.className = type;
}

function createCell(text) {
  const cell = document.createElement("td");
  cell.textContent = text ?? "";
  return cell;
}

function formatPrice(product) {
  if (product.price_label === "Sur devis" || product.price == null) {
    return "Sur devis";
  }

  return `${Number(product.price).toLocaleString("fr-FR")} FCFA`;
}

function getAvailabilityLabel(quantity) {
  if (quantity <= 0) return "Aucun stock local";
  if (quantity <= 3) return "Stock limité";
  return "Disponible";
}

function updateCategorySuggestions(products) {
  const categories = [
    ...new Set(
      products
        .map(product => (product.category || "").trim())
        .filter(Boolean)
    )
  ].sort((a, b) => a.localeCompare(b, "fr"));

  categorySuggestions.replaceChildren();

  for (const category of categories) {
    const option = document.createElement("option");
    option.value = category;
    categorySuggestions.appendChild(option);
  }
}

function clearImagePreview() {
  if (previewObjectUrl) {
    URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = null;
  }

  imagePreview.removeAttribute("src");
  imagePreview.hidden = true;
  imageFilename.textContent = "Aucune image sélectionnée";
}

function resetForm() {
  form.reset();

  productIdInput.value = "";
  activeInput.checked = true;
  showAvailabilityInput.checked = true;
  stockQuantityInput.value = "0";
  priceLabelInput.value = "Prix fixe";
  currentImageUrl = null;

  clearImagePreview();

  saveButton.textContent = "Enregistrer le produit";
  showMessage("");
}

function fillForm(product) {
  productIdInput.value = product.id;
  nameInput.value = product.name || "";
  categoryInput.value = product.category || "";
  priceInput.value = product.price ?? "";
  priceLabelInput.value = product.price_label || "Sur devis";
  stockQuantityInput.value = product.stock_quantity ?? 0;
  showAvailabilityInput.checked = product.show_availability ?? true;
  descriptionInput.value = product.description || "";
  activeInput.checked = Boolean(product.active);

  currentImageUrl = product.image_url || null;
  imageInput.value = "";

  clearImagePreview();

  if (currentImageUrl) {
    imagePreview.src = currentImageUrl;
    imagePreview.hidden = false;
    imageFilename.textContent = "Photo actuelle du produit";
  }

  saveButton.textContent = "Enregistrer les modifications";
  showMessage("Modification du produit sélectionné.", "success");

  window.scrollTo({ top: 0, behavior: "smooth" });
}

// Prévisualisation de l'image choisie
imageInput.addEventListener("change", () => {
  const file = imageInput.files?.[0];

  if (!file) {
    clearImagePreview();

    if (currentImageUrl) {
      imagePreview.src = currentImageUrl;
      imagePreview.hidden = false;
      imageFilename.textContent = "Photo actuelle du produit";
    }

    return;
  }

  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

  if (!allowedTypes.includes(file.type)) {
    imageInput.value = "";
    showMessage("Format non accepté. Choisissez JPG, PNG ou WEBP.");
    return;
  }

  if (file.size > MAX_IMAGE_SIZE) {
    imageInput.value = "";
    showMessage("L'image est trop volumineuse. Maximum autorisé : 5 Mo.");
    return;
  }

  if (previewObjectUrl) {
    URL.revokeObjectURL(previewObjectUrl);
  }

  previewObjectUrl = URL.createObjectURL(file);
  imagePreview.src = previewObjectUrl;
  imagePreview.hidden = false;
  imageFilename.textContent = file.name;

  showMessage("Image sélectionnée avec succès.", "success");
});

// Envoi de l'image vers Supabase Storage
async function uploadProductImage(file) {
  const extension = file.name.split(".").pop().toLowerCase();
  const safeName = file.name
    .replace(/\.[^/.]+$/, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9_-]/g, "-")
    .slice(0, 60);

  const filePath =
    `products/${crypto.randomUUID()}-${safeName}.${extension}`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type
    });

  if (uploadError) {
    throw uploadError;
  }

  const { data } = supabase.storage
    .from(BUCKET_NAME)
    .getPublicUrl(filePath);

  if (!data?.publicUrl) {
    throw new Error("Impossible de récupérer l'adresse publique de l'image.");
  }

  return data.publicUrl;
}

// Chargement des produits
async function loadProducts() {
  productsList.replaceChildren();

  const loadingRow = document.createElement("tr");
  const loadingCell = document.createElement("td");
  loadingCell.colSpan = 6;
  loadingCell.textContent = "Chargement des produits...";
  loadingRow.appendChild(loadingCell);
  productsList.appendChild(loadingRow);

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    productsList.replaceChildren();

    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 6;
    cell.textContent = "Impossible de charger les produits.";
    row.appendChild(cell);
    productsList.appendChild(row);

    console.error(error);
    showMessage("Erreur lors du chargement du catalogue.");
    return;
  }

  updateCategorySuggestions(data || []);
  productsList.replaceChildren();

  if (!data || data.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 6;
    cell.textContent = "Aucun produit enregistré pour le moment.";
    row.appendChild(cell);
    productsList.appendChild(row);
    return;
  }

  for (const product of data) {
    const row = document.createElement("tr");

    row.appendChild(createCell(product.name));
    row.appendChild(createCell(product.category));
    row.appendChild(createCell(formatPrice(product)));

    const stockCell = createCell(
      `${product.stock_quantity ?? 0} unité(s)`
    );

    if (product.show_availability) {
      stockCell.title = getAvailabilityLabel(product.stock_quantity ?? 0);
    } else {
      stockCell.title = "Disponibilité non affichée au public";
    }

    row.appendChild(stockCell);

    const statusCell = document.createElement("td");
    const status = document.createElement("span");

    status.className = product.active
      ? "product-status"
      : "product-status inactive";

    status.textContent = product.active ? "Visible" : "Masqué";
    statusCell.appendChild(status);
    row.appendChild(statusCell);

    const actionsCell = document.createElement("td");

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.textContent = "Modifier";
    editButton.dataset.action = "edit";
    editButton.dataset.id = product.id;

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.textContent = "Supprimer";
    deleteButton.className = "delete-button";
    deleteButton.dataset.action = "delete";
    deleteButton.dataset.id = product.id;

    actionsCell.append(editButton, deleteButton);
    row.appendChild(actionsCell);

    productsList.appendChild(row);
  }
}

// Enregistrement d'un produit
form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const name = nameInput.value.trim();
  const category = categoryInput.value.trim();
  const priceLabel = priceLabelInput.value;
  const rawPrice = priceInput.value.trim();
  const rawStock = stockQuantityInput.value.trim();
  const selectedFile = imageInput.files?.[0] || null;

  if (!name || !category) {
    showMessage("Veuillez remplir le nom et la catégorie.");
    return;
  }

  if (priceLabel === "Prix fixe" && rawPrice === "") {
    showMessage("Veuillez saisir le prix ou choisir « Sur devis ».");
    return;
  }

  const price = priceLabel === "Sur devis"
    ? null
    : Number(rawPrice);

  if (price !== null && (!Number.isFinite(price) || price < 0)) {
    showMessage("Le prix doit être un nombre positif.");
    return;
  }

  const stockQuantity = Number(rawStock);

  if (
    rawStock === "" ||
    !Number.isInteger(stockQuantity) ||
    stockQuantity < 0
  ) {
    showMessage("La quantité en stock doit être un nombre entier positif ou égal à zéro.");
    return;
  }

  if (selectedFile) {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(selectedFile.type)) {
      showMessage("Format non accepté. Choisissez JPG, PNG ou WEBP.");
      return;
    }

    if (selectedFile.size > MAX_IMAGE_SIZE) {
      showMessage("L'image ne doit pas dépasser 5 Mo.");
      return;
    }
  }

  const productId = productIdInput.value;

  saveButton.disabled = true;
  saveButton.textContent = selectedFile
    ? "Envoi de l'image..."
    : "Enregistrement...";

  cancelButton.disabled = true;
  showMessage("");

  try {
    let imageUrl = currentImageUrl;

    if (selectedFile) {
      imageUrl = await uploadProductImage(selectedFile);
    }

    const productData = {
      name,
      category,
      price,
      price_label: priceLabel,
      stock_quantity: stockQuantity,
      show_availability: showAvailabilityInput.checked,
      description: descriptionInput.value.trim(),
      image_url: imageUrl,
      active: activeInput.checked,
      updated_at: new Date().toISOString()
    };

    let result;

    if (productId) {
      result = await supabase
        .from("products")
        .update(productData)
        .eq("id", productId);
    } else {
      result = await supabase
        .from("products")
        .insert(productData);
    }

    if (result.error) {
      throw result.error;
    }

    resetForm();

    showMessage(
      productId
        ? "Produit modifié avec succès."
        : "Produit ajouté avec succès.",
      "success"
    );

    await loadProducts();

  } catch (error) {
    console.error("Erreur d'enregistrement :", error);

    showMessage(
      `Enregistrement impossible : ${error.message || "Erreur inconnue"}`,
      "error"
    );
  } finally {
    saveButton.disabled = false;
    cancelButton.disabled = false;

    saveButton.textContent = productIdInput.value
      ? "Enregistrer les modifications"
      : "Enregistrer le produit";
  }
});

// Modification et suppression des produits
productsList.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action]");

  if (!button) return;

  const productId = button.dataset.id;
  const action = button.dataset.action;

  if (action === "edit") {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("id", productId)
      .single();

    if (error || !data) {
      showMessage("Impossible de récupérer ce produit.");
      return;
    }

    fillForm(data);
  }

  if (action === "delete") {
    const confirmed = window.confirm(
      "Voulez-vous vraiment supprimer ce produit ?"
    );

    if (!confirmed) return;

    button.disabled = true;
    button.textContent = "Suppression...";

    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", productId);

    if (error) {
      console.error(error);
      showMessage("La suppression a échoué.");
      button.disabled = false;
      button.textContent = "Supprimer";
      return;
    }

    showMessage("Produit supprimé.", "success");
    await loadProducts();

    if (productIdInput.value === productId) {
      resetForm();
    }
  }
});

// Annulation du formulaire
cancelButton.addEventListener("click", resetForm);

// Déconnexion
logoutButton.addEventListener("click", async () => {
  logoutButton.disabled = true;
  logoutButton.textContent = "Déconnexion...";

  const { error } = await supabase.auth.signOut();

  if (error) {
    console.error(error);
    logoutButton.disabled = false;
    logoutButton.textContent = "Déconnexion";
    alert("La déconnexion a échoué. Réessaie.");
    return;
  }

  window.location.replace("index.html");
});

// Vérification de l'administrateur
async function initializeProductsPage() {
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
  await loadProducts();
}

initializeProductsPage();