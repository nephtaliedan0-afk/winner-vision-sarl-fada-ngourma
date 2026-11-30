
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const logoutButton = document.getElementById("logout-button");

async function protectDashboard() {
  try {
    // Vérifier si une session existe
    const { data: sessionData, error: sessionError } =
      await supabase.auth.getSession();

    if (sessionError || !sessionData.session) {
      window.location.replace("index.html");
      return;
    }

    // Récupérer et vérifier l'utilisateur auprès de Supabase
    const { data: userData, error: userError } =
      await supabase.auth.getUser();

    if (userError || !userData.user) {
      await supabase.auth.signOut();
      window.location.replace("index.html");
      return;
    }

    // Vérifier que l'utilisateur est bien administrateur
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

    // Afficher le tableau de bord uniquement après vérification
    document.body.classList.add("admin-authorized");

  } catch (error) {
    console.error("Erreur de protection :", error);
    await supabase.auth.signOut();
    window.location.replace("index.html");
  }
}

// Déconnexion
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

  window.location.replace("index.html");
});

// Contrôler les droits avant de laisser utiliser la page
protectDashboard();
