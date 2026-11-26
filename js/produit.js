
document.addEventListener("DOMContentLoaded", () => {
    chargerProduit();
});

async function chargerProduit() {
    const produitDetails = document.getElementById("productDetails");
    const produitIntrouvable = document.getElementById("productNotFound");

    try {
        const reponse = await fetch("data/catalogue.json");

        if (!reponse.ok) {
            throw new Error("Impossible de charger le catalogue.");
        }

        const donneesCatalogue = await reponse.json();

        // Lecture du nouveau format JSON
        const catalogue = Array.isArray(donneesCatalogue)
            ? donneesCatalogue
            : donneesCatalogue.produits || [];

        const params = new URLSearchParams(window.location.search);
        const idProduit = params.get("id");

        const produit = catalogue.find(item =>
            item.id === idProduit && item.actif === true
        );

        if (!produit) {
            afficherProduitIntrouvable();
            return;
        }

        afficherProduit(produit);

        produitDetails.hidden = false;
        produitIntrouvable.hidden = true;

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
    const disponibilite = document.getElementById("productDetailAvailability");
    const filAriane = document.getElementById("productBreadcrumbName");

    nom.textContent = produit.nom || "Produit";
    categorie.textContent = produit.categorie || "";
    description.textContent = produit.description || "Informations à venir.";
    disponibilite.textContent = produit.disponibilite || "À confirmer";
    filAriane.textContent = produit.nom || "Produit";

    if (
        produit.surDevis === true ||
        produit.prix === null ||
        produit.prix === undefined
    ) {
        prix.textContent = "Prix sur demande";
    } else {
        prix.textContent =
            `${Number(produit.prix).toLocaleString("fr-FR")} FCFA`;
    }

    afficherImages(produit.images || []);
    afficherCaracteristiques(produit.caracteristiques || []);
    preparerCommandes(produit);
    afficherAnnee();
}

function afficherImages(images) {
    const imagePrincipale = document.getElementById("productDetailImage");
    const placeholder = document.getElementById("productImagePlaceholder");
    const galerie = document.getElementById("productImageGallery");

    galerie.innerHTML = "";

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

    imagesValides.forEach((source, index) => {
        const bouton = document.createElement("button");
        const miniature = document.createElement("img");

        miniature.src = source;
        miniature.alt = `Image ${index + 1} du produit`;

        bouton.appendChild(miniature);

        if (index === 0) {
            bouton.classList.add("active");
        }

        bouton.addEventListener("click", () => {
            imagePrincipale.src = source;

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

    conteneur.innerHTML = "";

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

async function preparerCommandes(produit) {
    const boutonCommande = document.getElementById("productOrderButton");
    const boutonInformation = document.getElementById("productWhatsAppButton");

    try {
        const reponse = await fetch("data/config.json");

        if (!reponse.ok) {
            throw new Error("Impossible de charger la configuration.");
        }

        const configuration = await reponse.json();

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

    } catch (erreur) {
        console.error("Erreur de préparation de la commande :", erreur);
        boutonCommande.hidden = true;
        boutonInformation.hidden = true;
    }
}

function afficherProduitIntrouvable() {
    document.getElementById("productDetails").hidden = true;
    document.getElementById("productSpecificationsSection").hidden = true;
    document.getElementById("productNotFound").hidden = false;
}

function afficherAnnee() {
    const elementAnnee = document.getElementById("productCurrentYear");

    if (elementAnnee) {
        elementAnnee.textContent = new Date().getFullYear();
    }
}
