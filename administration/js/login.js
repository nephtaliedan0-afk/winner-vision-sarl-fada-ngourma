
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const form = document.getElementById("login-form");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const button = document.getElementById("login-button");
const message = document.getElementById("login-message");

function showMessage(text, type = "error") {
  message.textContent = text;
  message.className = type;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = emailInput.value.trim();
  const password = passwordInput.value;

  button.disabled = true;
  button.textContent = "Connexion en cours...";
  showMessage("");

  try {
    // Vérifier les identifiants avec Supabase
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      throw new Error("Adresse e-mail ou mot de passe incorrect.");
    }

    // Vérifier que le compte figure dans la liste des administrateurs
    const userId = data.user.id;

    const { data: admin, error: adminError } = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", userId)
      .maybeSingle();

    if (adminError) {
      throw new Error("Impossible de vérifier les droits administrateur.");
    }

    if (!admin) {
      await supabase.auth.signOut();
      throw new Error("Ce compte n'est pas autorisé à administrer le site.");
    }

    showMessage("Connexion réussie. Ouverture de votre espace...", "success");

    window.location.href = "dashboard.html";

  } catch (error) {
    showMessage(error.message || "Une erreur est survenue.");
    passwordInput.value = "";
  } finally {
    button.disabled = false;
    button.textContent = "Se connecter";
  }
});
