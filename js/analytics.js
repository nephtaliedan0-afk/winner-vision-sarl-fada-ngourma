
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

async function initialiserSuivi() {
    try {
        const response = await fetch("data/config.json");

        if (!response.ok) {
            throw new Error("Impossible de charger la configuration.");
        }

        const config = await response.json();

        const supabase = createClient(
            config.supabaseUrl,
            config.supabasePublishableKey
        );

        // Une session de navigation par onglet.
        let sessionId = sessionStorage.getItem("wv_session_id");

        if (!sessionId) {
            sessionId = crypto.randomUUID();
            sessionStorage.setItem("wv_session_id", sessionId);
        }

        // Enregistrer une seule visite par session.
        if (!sessionStorage.getItem("wv_visit_recorded")) {
            const { error } = await supabase
                .from("analytics_events")
                .insert({
                    event_type: "site_visit",
                    session_id: sessionId
                });

            if (error) throw error;

            sessionStorage.setItem("wv_visit_recorded", "true");
        }

        // Détecter une fiche produit.
        const page = window.location.pathname;
        const productId = new URLSearchParams(
            window.location.search
        ).get("id");

        if (
            page.endsWith("/produit.html") &&
            productId
        ) {
            const consultationKey = `wv_product_${productId}`;

            // Une consultation par produit et par session.
            if (!sessionStorage.getItem(consultationKey)) {
                const { error } = await supabase
                    .from("analytics_events")
                    .insert({
                        event_type: "product_view",
                        session_id: sessionId,
                        product_id: productId
                    });

                if (error) throw error;

                sessionStorage.setItem(consultationKey, "true");
            }
        }

    } catch (error) {
        // Le suivi ne doit jamais bloquer le site public.
        console.error("Erreur du suivi statistique :", error);
    }
}

initialiserSuivi();
