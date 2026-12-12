
document.addEventListener("DOMContentLoaded", () => {
    chargerProduit();
});

let configuration = {};

async function chargerConfiguration() {
    const reponse = await fetch("data/config.json");

    if (!reponse.ok) {
        throw new Error("Impossible de charger la configuration.");
    }

    configuration = await reponse.json();
}

async function chargerProduit() {
    try {
        await chargerConfiguration();

        const params = new URLSearchParams(window.location.search);
        const idProduit = params.get("id");

        if (!idProduit) {
            afficherProduitIntrouvable();
            return;
        }

        const supabaseUrl = configuration.supabaseUrl;
        const supabaseKey = configuration.supabasePublishableKey;

        if (!supabaseUrl || !supabaseKey) {
            throw new Error("Configuration Supabase manquante.");
        }

        const url =
            `${supabaseUrl}/rest/v1/products` +
            "?select=id,name,category,description,price,price_label,image_url,active,stock_quantity,show_availability" +
            `&id=eq.${encodeURIComponent(idProduit)}` +
            "&active=eq.true";

        const reponse = await fetch(url, {
            method: "GET",
            headers: {
                apikey: supabaseKey,
                Authorization: `Bearer ${supabaseKey}`
            }
        });

        if (!reponse.ok) {
            throw new Error("Impossible de récupérer le produit depuis Supabase.");
        }

        const produits = await reponse.json();

        if (!produits || produits.length === 0) {
            afficherProduitIntrouvable();
            return;
        }

        const donnees = produits[0];

        const produit = {
            id: donnees.id,
            nom: donnees.name,
            categorie: donnees.category,
            description: donnees.description || "",
            prix: donnees.price,
            surDevis:
                donnees.price === null ||
                donnees.price_label === "Sur devis",
            images: donnees.image_url ? [donnees.image_url] : [],
            actif: donnees.active,
            stockQuantity: Number(donnees.stock_quantity || 0),
            showAvailability: donnees.show_availability === true,
            caracteristiques: []
        };

        afficherProduit(produit);

        document.getElementById("productDetails").hidden = false;
        document.getElementById("productNotFound").hidden = true;

        document.title = `${produit.nom} | Winner Vision SARL`;

    } catch (erreur) {
        console.error("Erreur lors du chargement du produit :", erreur);
        afficherProduitIntrouvable();
    }
}

function afficherProduit(produit) {
    const nom = document.getElementById("productDetailName");
    const categorie = document.getElementById("productDetailCategory");
    const description = document.getElementById("productDetailDescription");
    const prix = document.getElementById("productDetailPrice");
    const filAriane = document.getElementById("productBreadcrumbName");

    nom.textContent = produit.nom || "Produit";
    categorie.textContent = produit.categorie || "";
    description.textContent = produit.description || "Informations à venir.";
    filAriane.textContent = produit.nom || "Produit";

    if (produit.surDevis || produit.prix === null || produit.prix === undefined) {
        prix.textContent = "Prix sur demande";
    } else {
        prix.textContent =
            `${Number(produit.prix).toLocaleString("fr-FR")} FCFA`;
    }

    afficherDisponibilite(produit);
    afficherImages(produit.images || []);
    afficherCaracteristiques(produit.caracteristiques || []);
    preparerCommandes(produit);
    afficherAnnee();
}

function afficherDisponibilite(produit) {
    const conteneur = document.getElementById("productAvailabilityContainer");
    const disponibilite = document.getElementById("productDetailAvailability");

    if (!conteneur || !disponibilite) return;

    if (!produit.showAvailability) {
        conteneur.hidden = true;
        return;
    }

    const stock = produit.stockQuantity;

    disponibilite.className = "";

    if (stock <= 0) {
        disponibilite.textContent =
            "Disponibilité à confirmer : contactez-nous.";

        disponibilite.classList.add("availability-contact");

    } else if (stock <= 3) {
        disponibilite.textContent = "Stock limité";

        disponibilite.classList.add("availability-limited");

    } else {
        disponibilite.textContent = "Disponible";

        disponibilite.classList.add("availability-available");
    }

    conteneur.hidden = false;
}

function afficherImages(images) {
    const imagePrincipale = document.getElementById("productDetailImage");
    const placeholder = document.getElementById("productImagePlaceholder");
    const galerie = document.getElementById("productImageGallery");

    galerie.replaceChildren();

    const imagesValides = images.filter(image =>
        typeof image === "string" && image.trim() !== ""
    );

    if (imagesValides.length === 0) {
        imagePrincipale.style.display = "none";
        placeholder.style.display = "block";
        return;
    }

    imagePrincipale.style.display = "block";
    placeholder.style.display = "none";

    imagePrincipale.src = imagesValides[0];
    imagePrincipale.alt = "Image du produit";

    imagePrincipale.onerror = () => {
        imagePrincipale.style.display = "none";
        placeholder.textContent = "Image indisponible";
        placeholder.style.display = "block";
    };

    imagesValides.forEach((source, index) => {
        const bouton = document.createElement("button");
        bouton.type = "button";

        const miniature = document.createElement("img");
        miniature.src = source;
        miniature.alt = `Image ${index + 1} du produit`;

        bouton.appendChild(miniature);

        if (index === 0) {
            bouton.classList.add("active");
        }

        bouton.addEventListener("click", () => {
            imagePrincipale.src = source;
            imagePrincipale.style.display = "block";
            placeholder.style.display = "none";

            galerie.querySelectorAll("button").forEach(element => {
                element.classList.remove("active");
            });

            bouton.classList.add("active");
        });

        galerie.appendChild(bouton);
    });
}

function afficherCaracteristiques(caracteristiques) {
    const section = document.getElementById("productSpecificationsSection");
    const conteneur = document.getElementById("productSpecifications");

    conteneur.replaceChildren();

    const valeursValides = caracteristiques.filter(item =>
        item &&
        item.nom &&
        item.valeur &&
        item.valeur !== "À renseigner"
    );

    if (valeursValides.length === 0) {
        section.hidden = true;
        return;
    }

    const tableau = document.createElement("table");
    const corps = document.createElement("tbody");

    valeursValides.forEach(item => {
        const ligne = document.createElement("tr");
        const nom = document.createElement("th");
        const valeur = document.createElement("td");

        nom.textContent = item.nom;
        valeur.textContent = item.valeur;

        ligne.appendChild(nom);
        ligne.appendChild(valeur);
        corps.appendChild(ligne);
    });

    tableau.appendChild(corps);
    conteneur.appendChild(tableau);

    section.hidden = false;
}

function preparerCommandes(produit) {
    const boutonCommande = document.getElementById("productOrderButton");
    const boutonInformation = document.getElementById("productWhatsAppButton");

    const numeroWhatsApp = String(configuration.whatsapp || "")
        .replace(/\D/g, "");

    if (!numeroWhatsApp) {
        boutonCommande.hidden = true;
        boutonInformation.hidden = true;
        return;
    }

    const message =
        `Bonjour Winner Vision SARL,\n\n` +
        `Je suis intéressé(e) par ce produit :\n` +
        `Nom : ${produit.nom}\n` +
        `Catégorie : ${produit.categorie}\n` +
        `Référence : ${produit.id}\n\n` +
        `Pouvez-vous me confirmer le prix et la disponibilité ?`;

    const lienWhatsApp =
        `https://wa.me/${numeroWhatsApp}?text=${encodeURIComponent(message)}`;

    boutonCommande.href = lienWhatsApp;
    boutonInformation.href = lienWhatsApp;
}

function afficherProduitIntrouvable() {
    document.getElementById("productDetails").hidden = true;
    document.getElementById("productSpecificationsSection").hidden = true;
    document.getElementById("productNotFound").hidden = false;
    afficherAnnee();
}

function afficherAnnee() {
    const elementAnnee = document.getElementById("productCurrentYear");

    if (elementAnnee) {
        elementAnnee.textContent = new Date().getFullYear();
    }
}
