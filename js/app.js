
let configuration = {};

document.addEventListener("DOMContentLoaded", async () => {
    initialiserMenu();

    await chargerConfiguration();

    await chargerCatalogue();

    chargerProfil();
    initialiserFormulaire();
    afficherAnnee();
});

function initialiserMenu() {
    const boutonMenu = document.getElementById("menuToggle");
    const navigation = document.getElementById("navigation");

    if (boutonMenu && navigation) {
        boutonMenu.addEventListener("click", () => {
            navigation.classList.toggle("active");
        });

        navigation.querySelectorAll("a").forEach(lien => {
            lien.addEventListener("click", () => {
                navigation.classList.remove("active");
            });
        });
    }
}

async function chargerConfiguration() {
    try {
        const reponse = await fetch("data/config.json");
        if (!reponse.ok) throw new Error("Configuration inaccessible");

        configuration = await reponse.json();

        const telephone = document.getElementById("phoneLink");
        const whatsapp = document.getElementById("whatsappLink");
        const adresse = document.getElementById("companyAddress");
        const flottant = document.getElementById("floatingWhatsapp");

        if (telephone && configuration.telephone) {
            telephone.textContent = configuration.telephone;
            telephone.href = `tel:${configuration.telephone.replace(/\s/g, "")}`;
        }

        if (whatsapp && configuration.whatsapp) {
            whatsapp.href = creerLienWhatsApp(
                configuration.whatsapp,
                "Bonjour Winner Vision SARL, je souhaite obtenir des informations."
            );
        }

        if (adresse && configuration.adresse) {
            adresse.textContent = configuration.adresse;
        }

        if (flottant && configuration.whatsapp) {
            flottant.href = creerLienWhatsApp(
                configuration.whatsapp,
                "Bonjour Winner Vision SARL."
            );
        }

    } catch (erreur) {
        console.error("Erreur de configuration :", erreur);
    }
}


async function chargerCatalogue() {
    const grille = document.getElementById("productsGrid");
    const filtres = document.getElementById("catalogueFilters");

    if (!grille) return;

    try {
        let produits = [];

        // 1. Essayer de charger les produits depuis Supabase
        if (
            configuration.supabaseUrl &&
            configuration.supabasePublishableKey
        ) {
            const url =
                `${configuration.supabaseUrl}/rest/v1/products` +
                "?select=id,name,category,description,price,price_label,image_url,active" +
                "&active=eq.true" +
                "&order=created_at.desc";

            const reponse = await fetch(url, {
                headers: {
                    apikey: configuration.supabasePublishableKey,
                    Authorization:
                        `Bearer ${configuration.supabasePublishableKey}`
                }
            });

            if (!reponse.ok) {
                throw new Error(
                    "Impossible de récupérer les produits Supabase"
                );
            }

            const produitsSupabase = await reponse.json();

            // Adapter les champs Supabase au format utilisé par le site
            produits = produitsSupabase.map(produit => ({
                id: produit.id,
                nom: produit.name,
                categorie: produit.category,
                description: produit.description || "",
                prix: produit.price,
                surDevis:
                    produit.price === null ||
                    String(produit.price_label || "")
                        .toLowerCase()
                        .includes("devis"),
                images: produit.image_url
                    ? [produit.image_url]
                    : [],
                actif: produit.active === true
            }));

        } else {
            throw new Error("Configuration Supabase manquante");
        }

        // 2. Afficher les produits récupérés
        afficherFiltres(produits, filtres);
        afficherProduits(produits, grille);

    } catch (erreur) {
        console.error("Erreur Supabase catalogue :", erreur);

        // 3. En cas d'échec, utiliser l'ancien catalogue JSON
        try {
            const reponse = await fetch("data/catalogue.json");

            if (!reponse.ok) {
                throw new Error("Catalogue JSON inaccessible");
            }

            const donneesCatalogue = await reponse.json();

            const catalogueJSON = Array.isArray(donneesCatalogue)
                ? donneesCatalogue
                : donneesCatalogue.produits || [];

            const produitsActifs = catalogueJSON.filter(produit =>
                produit.actif === true
            );

            afficherFiltres(produitsActifs, filtres);
            afficherProduits(produitsActifs, grille);

        } catch (erreurJSON) {
            console.error("Erreur catalogue JSON :", erreurJSON);

            grille.innerHTML =
                "<p>Impossible de charger les produits pour le moment.</p>";
        }
    }
}


function afficherFiltres(produits, conteneur) {
    if (!conteneur) return;

    const categories = [
        ...new Set(
            produits.map(produit => produit.categorie).filter(Boolean)
        )
    ];

    conteneur.innerHTML = "";

    const boutonTous = document.createElement("button");
    boutonTous.textContent = "Tous les produits";
    boutonTous.className = "filter-btn active";

    boutonTous.addEventListener("click", () => {
        conteneur.querySelectorAll("button").forEach(bouton =>
            bouton.classList.remove("active")
        );

        boutonTous.classList.add("active");
        filtrerProduits(produits, "tous");
    });

    conteneur.appendChild(boutonTous);

    categories.forEach(categorie => {
        const bouton = document.createElement("button");

        bouton.textContent = categorie;
        bouton.className = "filter-btn";

        bouton.addEventListener("click", () => {
            conteneur.querySelectorAll("button").forEach(element =>
                element.classList.remove("active")
            );

            bouton.classList.add("active");
            filtrerProduits(produits, categorie);
        });

        conteneur.appendChild(bouton);
    });
}

function filtrerProduits(produits, categorie) {
    const grille = document.getElementById("productsGrid");

    const resultat = categorie === "tous"
        ? produits
        : produits.filter(produit =>
            produit.categorie === categorie
        );

    afficherProduits(resultat, grille);
}

function afficherProduits(produits, grille) {
    if (!grille) return;

    grille.innerHTML = "";

    if (produits.length === 0) {
        grille.innerHTML =
            "<p>Aucun produit disponible dans cette catégorie.</p>";
        return;
    }

    produits.forEach(produit => {
        const carte = document.createElement("article");
        carte.className = "product-card";

        const image = document.createElement("img");
        image.className = "product-image";
        image.alt = produit.nom || "Produit";

        if (produit.images && produit.images.length > 0) {
            image.src = produit.images[0];
        } else {
            image.style.display = "none";
        }

        const contenu = document.createElement("div");
        contenu.className = "product-content";

        const titre = document.createElement("h3");
        titre.textContent = produit.nom || "Produit";

        const categorie = document.createElement("p");
        categorie.className = "product-category";
        categorie.textContent = produit.categorie || "";

        const description = document.createElement("p");
        description.textContent = produit.description || "";

        const prix = document.createElement("p");
        prix.className = "product-price";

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

        const actions = document.createElement("div");
        actions.className = "product-actions";

        const bouton = document.createElement("a");
        bouton.className = "btn btn-primary";
        bouton.textContent = "Voir le produit";
        bouton.href =
            `produit.html?id=${encodeURIComponent(produit.id)}`;

        actions.appendChild(bouton);

        contenu.appendChild(categorie);
        contenu.appendChild(titre);
        contenu.appendChild(description);
        contenu.appendChild(prix);
        contenu.appendChild(actions);

        carte.appendChild(image);
        carte.appendChild(contenu);

        grille.appendChild(carte);
    });
}

async function chargerProfil() {
    const section = document.getElementById("founderSection");

    if (!section) return;

    try {
        const reponse = await fetch("data/profil.json");
        if (!reponse.ok) throw new Error("Profil inaccessible");

        const profil = await reponse.json();

        if (!profil.actif) {
            section.style.display = "none";
            return;
        }

        section.style.display = "";

        const nom = document.getElementById("founderName");
        const bio = document.getElementById("founderBio");
        const photo = document.getElementById("founderPhoto");
        const cv = document.getElementById("founderCV");

        if (nom) nom.textContent = profil.nom || "";
        if (bio) bio.textContent = profil.biographie || "";

        if (photo && profil.photo) {
            photo.src = profil.photo;
            photo.alt = profil.nom || "Fondateur";
        }

        if (cv && profil.cv) {
            cv.href = profil.cv;
            cv.style.display = "";
        } else if (cv) {
            cv.style.display = "none";
        }

    } catch (erreur) {
        console.error("Erreur profil :", erreur);
    }
}



function initialiserFormulaire() {
    const formulaire = document.getElementById("contactForm");

    if (!formulaire) return;

    formulaire.addEventListener("submit", async evenement => {
        evenement.preventDefault();

        const statut = document.getElementById("formStatus");
        const bouton = formulaire.querySelector('button[type="submit"]');

        const afficherStatut = message => {
            if (statut) statut.textContent = message;
        };

        if (!configuration.web3formsKey) {
            afficherStatut("La configuration Web3Forms est manquante.");
            return;
        }

        if (
            !configuration.supabaseUrl ||
            !configuration.supabasePublishableKey
        ) {
            afficherStatut("La connexion à la base de données est indisponible.");
            return;
        }

        const donnees = new FormData(formulaire);

        const demande = {
            name: (donnees.get("name") || "").trim(),
            email: (donnees.get("email") || "").trim(),
            phone: (donnees.get("phone") || "").trim(),
            subject: (donnees.get("subject") || "").trim(),
            message: (donnees.get("message") || "").trim()
};

        if (bouton) bouton.disabled = true;

        afficherStatut("Enregistrement et envoi en cours...");

        try {
            // 1. Enregistrer dans Supabase
            const reponseSupabase = await fetch(
                `${configuration.supabaseUrl}/rest/v1/contact_requests`,
                {
                    method: "POST",
                    headers: {
                        apikey: configuration.supabasePublishableKey,
                        Authorization:
                            `Bearer ${configuration.supabasePublishableKey}`,
                        "Content-Type": "application/json",
                        Prefer: "return=minimal"
                    },
                    body: JSON.stringify(demande)
                }
            );

            if (!reponseSupabase.ok) {
                const details = await reponseSupabase.text();

                throw new Error(
                    `Supabase (${reponseSupabase.status}) : ${details}`
                );
            }

        } catch (erreur) {
            console.error("Erreur Supabase :", erreur);
            afficherStatut(erreur.message);
            if (bouton) bouton.disabled = false;
            return;
        }

        // 2. Envoyer le message par Web3Forms
        try {
            donnees.append("access_key", configuration.web3formsKey);

            const reponseWeb3Forms = await fetch(
                "https://api.web3forms.com/submit",
                {
                    method: "POST",
                    body: donnees
                }
            );

            const texteReponse = await reponseWeb3Forms.text();

            let resultat;

            try {
                resultat = JSON.parse(texteReponse);
            } catch {
                throw new Error(
                    `Réponse Web3Forms non valide (HTTP ${reponseWeb3Forms.status}) : ${texteReponse}`
                );
            }

            if (!reponseWeb3Forms.ok || !resultat.success) {
                console.error("Réponse Web3Forms :", {
                    status: reponseWeb3Forms.status,
                    resultat
                });

                throw new Error(
                    `Web3Forms (${reponseWeb3Forms.status}) : ${
                        resultat.message || "Envoi refusé par le serveur."
                    }`
                );
            }

            afficherStatut(
                "Votre message a été envoyé avec succès."
            );

            formulaire.reset();

        } catch (erreur) {
            console.error("Erreur Web3Forms :", erreur);

            afficherStatut(
                "Votre demande est enregistrée dans notre système, " +
                "mais l'e-mail n'a pas pu être envoyé. " +
                erreur.message
            );

        } finally {
            if (bouton) bouton.disabled = false;
        }
    });
}



function creerLienWhatsApp(numero, message) {
    const numeroNettoye = String(numero).replace(/\D/g, "");

    return `https://wa.me/${numeroNettoye}?text=${encodeURIComponent(message)}`;
}

function afficherAnnee() {
    const element = document.getElementById("currentYear");

    if (element) {
        element.textContent = new Date().getFullYear();
    }
}

function preparerCommande(nomProduit) {
    const sujet = document.getElementById("subject");
    const message = document.getElementById("message");

    if (sujet) {
        sujet.value = `Commande : ${nomProduit}`;
    }

    if (message) {
        message.value =
            `Bonjour, je souhaite commander le produit suivant : ${nomProduit}. Merci de me communiquer les informations nécessaires.`;
    }

    document.getElementById("contact")?.scrollIntoView({
        behavior: "smooth"
    });
}
