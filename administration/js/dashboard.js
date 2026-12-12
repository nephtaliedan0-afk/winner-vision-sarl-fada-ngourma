
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const logoutButton = document.getElementById("logout-button");

document.addEventListener("DOMContentLoaded", async () => {
    await protegerDashboard();
});

async function protegerDashboard() {
    try {
        const { data: sessionData, error: sessionError } =
            await supabase.auth.getSession();

        if (sessionError || !sessionData.session) {
            window.location.href = "index.html";
            return;
        }

        const { data: userData, error: userError } =
            await supabase.auth.getUser();

        if (userError || !userData.user) {
            window.location.href = "index.html";
            return;
        }

        const { data: admin, error: adminError } = await supabase
            .from("admin_users")
            .select("user_id")
            .eq("user_id", userData.user.id)
            .maybeSingle();

        if (adminError || !admin) {
            await supabase.auth.signOut();
            window.location.href = "index.html";
            return;
        }

        // L'administrateur est autorisé à accéder au tableau de bord.
        document.body.classList.add("admin-authorized");

        // Charger les statistiques réelles disponibles.
        await chargerStatistiques();
        await chargerStatistiquesSuivi();

    } catch (error) {
        console.error("Erreur de protection du tableau de bord :", error);
        window.location.href = "index.html";
    }
}

async function chargerStatistiques() {

    const produitsElement = document.getElementById("stat-produits");
    const demandesElement = document.getElementById("stat-demandes");

    // Nombre de produits actifs.
    try {
        const { count, error } = await supabase
            .from("products")
            .select("*", { count: "exact", head: true })
            .eq("active", true);

        if (error) throw error;

        produitsElement.textContent = count ?? 0;

    } catch (error) {
        console.error("Erreur de chargement des produits :", error);
        produitsElement.textContent = "Indisponible";
    }

    // Nombre total de demandes clients.
    try {
        const { count, error } = await supabase
            .from("contact_requests")
            .select("*", { count: "exact", head: true });

        if (error) throw error;

        demandesElement.textContent = count ?? 0;

    } catch (error) {
        console.error("Erreur de chargement des demandes :", error);
        demandesElement.textContent = "Indisponible";
    }
}

// Déconnexion de l'administrateur.
if (logoutButton) {
    logoutButton.addEventListener("click", async () => {
        logoutButton.disabled = true;
        logoutButton.textContent = "Déconnexion...";

        const { error } = await supabase.auth.signOut();

        if (error) {
            console.error("Erreur de déconnexion :", error);
            logoutButton.disabled = false;
            logoutButton.textContent = "Déconnexion";
            alert("La déconnexion a échoué. Réessaie.");
            return;
        }

        window.location.href = "index.html";
    });
}


async function chargerStatistiquesSuivi() {

    // Nombre de sessions ayant visité le site.
    const visitesElement = document.getElementById("stat-visites");

    try {
        const { count, error } = await supabase
            .from("analytics_events")
            .select("*", { count: "exact", head: true })
            .eq("event_type", "site_visit");

        if (error) throw error;

        visitesElement.textContent = count ?? 0;

    } catch (error) {
        console.error("Erreur de chargement des visites :", error);
        visitesElement.textContent = "Indisponible";
    }

    // Nombre de consultations des fiches produits.
    const consultationsElement = document.getElementById(
        "stat-consultations"
    );

    try {
        const { count, error } = await supabase
            .from("analytics_events")
            .select("*", { count: "exact", head: true })
            .eq("event_type", "product_view");

        if (error) throw error;

        consultationsElement.textContent = count ?? 0;

    } catch (error) {
        console.error("Erreur de chargement des consultations :", error);
        consultationsElement.textContent = "Indisponible";
    }
}
