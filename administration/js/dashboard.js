
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

import {
  SUPABASE_URL,
  SUPABASE_ANON_KEY
} from "./config.js";

const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);

const logoutButton = document.getElementById("logout-button");

/**
 * Vérification de l'accès administrateur
 */
async function protectDashboard() {

  try {

    // Vérifier l'existence d'une session
    const {
      data: sessionData,
      error: sessionError
    } = await supabase.auth.getSession();

    if (sessionError || !sessionData.session) {

      window.location.replace("index.html");
      return;

    }

    // Vérifier l'identité de l'utilisateur
    const {
      data: userData,
      error: userError
    } = await supabase.auth.getUser();

    if (userError || !userData.user) {

      await supabase.auth.signOut();

      window.location.replace("index.html");
      return;

    }

    // Vérifier les droits administrateur
    const {
      data: admin,
      error: adminError
    } = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", userData.user.id)
      .maybeSingle();

    if (adminError || !admin) {

      await supabase.auth.signOut();

      window.location.replace("index.html");
      return;

    }

    // Autoriser l'affichage du tableau de bord
    document.body.classList.add("admin-authorized");

  } catch (error) {

    console.error(
      "Erreur de protection du tableau de bord :",
      error
    );

    await supabase.auth.signOut();

    window.location.replace("index.html");

  }

}


/**
 * Déconnexion de l'administrateur
 */
if (logoutButton) {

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

      console.error(
        "Erreur de déconnexion :",
        error
      );

      alert(
        "La déconnexion a échoué. Réessaie."
      );

      logoutButton.disabled = false;

      logoutButton.textContent = "Déconnexion";

    }

  });

}


/**
 * Démarrage du contrôle de sécurité
 */
protectDashboard();
