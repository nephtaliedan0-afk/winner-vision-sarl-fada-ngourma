
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

import {
    SUPABASE_URL,
    SUPABASE_ANON_KEY
} from "./config.js";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const formulaire = document.getElementById("coordinates-form");
const statut = document.getElementById("coordinates-status");
const bouton = document.getElementById("save-coordinates");
const logoutButton = document.getElementById("logout-button");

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

async function chargerCoordonnees() {
    statut.textContent = "Chargement des coordonnées...";

    const { data, error } = await supabase
        .from("site_settings")
        .select("telephone, whatsapp, adresse")
        .eq("id", 1)
        .single();

    if (error) {
        console.error(error);
        statut.textContent = "Impossible de charger les coordonnées.";
        return;
    }

    document.getElementById("telephone").value = data.telephone || "";
    document.getElementById("whatsapp").value = data.whatsapp || "";
    document.getElementById("adresse").value = data.adresse || "";

    statut.textContent = "";
}

formulaire.addEventListener("submit", async evenement => {
    evenement.preventDefault();

    bouton.disabled = true;
    bouton.textContent = "Enregistrement...";
    statut.textContent = "";

    const coordonnees = {
        telephone: document.getElementById("telephone").value.trim(),
        whatsapp: document.getElementById("whatsapp").value.trim(),
        adresse: document.getElementById("adresse").value.trim(),
        updated_at: new Date().toISOString()
    };

    try {
        const { error } = await supabase
            .from("site_settings")
            .update(coordonnees)
            .eq("id", 1);

        if (error) throw error;

        statut.textContent = "Les coordonnées ont été enregistrées avec succès.";

    } catch (erreur) {
        console.error(erreur);
        statut.textContent = "Erreur : " + erreur.message;

    } finally {
        bouton.disabled = false;
        bouton.textContent = "Enregistrer les coordonnées";
    }
});

logoutButton.addEventListener("click", async () => {
    await supabase.auth.signOut();
    window.location.replace("index.html");
});

(async () => {
    if (await protegerPage()) {
        await chargerCoordonnees();
    }
})();
