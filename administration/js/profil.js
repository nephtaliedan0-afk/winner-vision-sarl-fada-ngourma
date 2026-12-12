
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

import {
    SUPABASE_URL,
    SUPABASE_ANON_KEY
} from "./config.js";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const BUCKET_NAME = "products-images";

const formulaire = document.getElementById("founder-form");
const statut = document.getElementById("founder-status");
const bouton = document.getElementById("save-founder");
const logoutButton = document.getElementById("logout-button");

let photoActuelle = "";
let cvActuel = "";

async function protegerPage() {
    const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

    if (sessionError || !sessionData.session) {
        window.location.replace("index.html");
        return false;
    }

    const { data: userData, error: userError } =
        await supabase.auth.getUser();

    if (userError || !userData.user) {
        await supabase.auth.signOut();
        window.location.replace("index.html");
        return false;
    }

    const { data: admin, error: adminError } = await supabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", userData.user.id)
        .maybeSingle();

    if (adminError || !admin) {
        await supabase.auth.signOut();
        window.location.replace("index.html");
        return false;
    }

    document.body.classList.add("admin-authorized");
    return true;
}

async function chargerProfil() {
    statut.textContent = "Chargement du profil...";

    const { data, error } = await supabase
        .from("founder_profile")
        .select("*")
        .eq("id", 1)
        .single();

    if (error) {
        console.error(error);
        statut.textContent = "Impossible de charger le profil.";
        return;
    }

    document.getElementById("founder-name").value = data.nom || "";
    document.getElementById("founder-bio").value = data.biographie || "";
    document.getElementById("founder-active").checked = data.actif === true;

    photoActuelle = data.photo || "";
    cvActuel = data.cv || "";

    afficherApercuPhoto(photoActuelle);

    const cvCourant = document.getElementById("founder-cv-current");

    if (cvActuel) {
        const lien = document.createElement("a");
        lien.href = cvActuel;
        lien.target = "_blank";
        lien.rel = "noopener";
        lien.textContent = "Consulter le CV actuellement enregistré";
        cvCourant.replaceChildren(lien);
    } else {
        cvCourant.textContent = "Aucun CV enregistré.";
    }

    statut.textContent = "";
}

function afficherApercuPhoto(url) {
    const apercu = document.getElementById("founder-photo-preview");

    if (url) {
        apercu.src = url;
        apercu.hidden = false;
    } else {
        apercu.removeAttribute("src");
        apercu.hidden = true;
    }
}

async function envoyerFichier(fichier, dossier, typesAutorises, tailleMax) {
    if (!fichier) return null;

    if (!typesAutorises.includes(fichier.type)) {
        throw new Error("Le format du fichier n'est pas accepté.");
    }

    if (fichier.size > tailleMax) {
        throw new Error("Le fichier dépasse la taille maximale autorisée.");
    }

    const extension = fichier.name.split(".").pop().toLowerCase();
    const nomSecurise = fichier.name
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-zA-Z0-9._-]/g, "-");

    const chemin =
        `founder/${dossier}/${Date.now()}-${nomSecurise}`;

    const { error } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(chemin, fichier, {
            contentType: fichier.type,
            upsert: false
        });

    if (error) throw error;

    const { data } = supabase.storage
        .from(BUCKET_NAME)
        .getPublicUrl(chemin);

    return data.publicUrl;
}

formulaire.addEventListener("submit", async evenement => {
    evenement.preventDefault();

    bouton.disabled = true;
    bouton.textContent = "Enregistrement...";
    statut.textContent = "";

    try {
        const photoFichier =
            document.getElementById("founder-photo").files[0];

        const cvFichier =
            document.getElementById("founder-cv").files[0];

        if (photoFichier) {
            statut.textContent = "Téléversement de la photo...";

            photoActuelle = await envoyerFichier(
                photoFichier,
                "photos",
                ["image/jpeg", "image/png", "image/webp"],
                5 * 1024 * 1024
            );
        }

        if (cvFichier) {
            statut.textContent = "Téléversement du CV...";

            cvActuel = await envoyerFichier(
                cvFichier,
                "cv",
                ["application/pdf"],
                10 * 1024 * 1024
            );
        }

        const profil = {
            actif: document.getElementById("founder-active").checked,
            nom: document.getElementById("founder-name").value.trim(),
            biographie: document.getElementById("founder-bio").value.trim(),
            photo: photoActuelle,
            cv: cvActuel,
            updated_at: new Date().toISOString()
        };

        statut.textContent = "Enregistrement du profil...";

        const { error } = await supabase
            .from("founder_profile")
            .update(profil)
            .eq("id", 1);

        if (error) throw error;

        afficherApercuPhoto(photoActuelle);

        statut.textContent =
            "Le profil du fondateur a été enregistré avec succès.";

    } catch (erreur) {
        console.error(erreur);
        statut.textContent = "Erreur : " + erreur.message;

    } finally {
        bouton.disabled = false;
        bouton.textContent = "Enregistrer le profil";
    }
});

document.getElementById("founder-photo").addEventListener("change", evenement => {
    const fichier = evenement.target.files[0];

    if (fichier) {
        const url = URL.createObjectURL(fichier);
        afficherApercuPhoto(url);
    }
});

logoutButton.addEventListener("click", async () => {
    await supabase.auth.signOut();
    window.location.replace("index.html");
});

(async () => {
    if (await protegerPage()) {
        await chargerProfil();
    }
})();
