package fr.tirasoumi.alpestopo;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Écrit ou efface ma dernière position dans un groupe, directement auprès de Firestore : téléphone verrouillé,
 * Android ralentit les envois de la page. Les droits sont ceux de regles/firestore.rules, avec le compte connecté.
 * Aucune position n'est gardée ici : un envoi raté est perdu, le suivant porte la position du moment.
 */
class Envoi {

    String base = "https://firestore.googleapis.com/v1", jetons = "https://securetoken.googleapis.com/v1/token";
    private final String cle, nom, banque;
    private String renouveau, jeton;
    private long finJeton;

    Envoi(String projet, String cle, String renouveau, String groupe, String membre) {
        this.cle = cle;
        this.renouveau = renouveau;
        banque = "projects/" + projet + "/databases/(default)/documents";
        nom = banque + "/groupes/" + groupe + "/positions/" + membre;
    }

    /** Code de réponse : 200 si c'est écrit, 403 si le groupe ne veut plus de moi. */
    int poser(double la, double lo, double precision, long fin) throws IOException, JSONException {
        JSONObject champs = new JSONObject()
            .put("la", new JSONObject().put("doubleValue", la))
            .put("lo", new JSONObject().put("doubleValue", lo))
            .put("p", new JSONObject().put("doubleValue", precision))
            .put("fin", new JSONObject().put("timestampValue", Instant.ofEpochMilli(fin).toString()));
        return ecrire(new JSONObject()
            .put("update", new JSONObject().put("name", nom).put("fields", champs))
            .put("updateTransforms", new JSONArray().put(new JSONObject().put("fieldPath", "t").put("setToServerValue", "REQUEST_TIME"))));
    }

    int effacer() throws IOException, JSONException {
        return ecrire(new JSONObject().put("delete", nom));
    }

    private int ecrire(JSONObject ecriture) throws IOException, JSONException {
        String corps = new JSONObject().put("writes", new JSONArray().put(ecriture)).toString(), url = base + "/" + banque + ":commit";
        int code = envoyer(url, "application/json", corps, jeton(false)).code;
        return code == 401 ? envoyer(url, "application/json", corps, jeton(true)).code : code;
    }

    /** Le laissez-passer de Google dure une heure : on en redemande un avant qu'il expire. */
    private String jeton(boolean neuf) throws IOException, JSONException {
        if (!neuf && jeton != null && System.currentTimeMillis() < finJeton) return jeton;
        Reponse r = envoyer(jetons + "?key=" + cle, "application/x-www-form-urlencoded", "grant_type=refresh_token&refresh_token=" + URLEncoder.encode(renouveau, "UTF-8"), null);
        // 400 : compte supprimé, bloqué ou déconnecté partout. Inutile d'insister
        if (r.code == 400) throw new Refus();
        if (r.code != 200) throw new IOException("jeton " + r.code);
        JSONObject o = new JSONObject(r.texte);
        jeton = o.getString("id_token");
        renouveau = o.optString("refresh_token", renouveau);
        finJeton = System.currentTimeMillis() + (o.optLong("expires_in", 3600) - 300) * 1000;
        return jeton;
    }

    private static Reponse envoyer(String url, String type, String corps, String porteur) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        try {
            c.setConnectTimeout(10000);
            c.setReadTimeout(10000);
            c.setRequestMethod("POST");
            c.setDoOutput(true);
            c.setRequestProperty("Content-Type", type);
            if (porteur != null) c.setRequestProperty("Authorization", "Bearer " + porteur);
            try (OutputStream o = c.getOutputStream()) {
                o.write(corps.getBytes(StandardCharsets.UTF_8));
            }
            int code = c.getResponseCode();
            ByteArrayOutputStream lu = new ByteArrayOutputStream();
            try (InputStream i = code < 400 ? c.getInputStream() : c.getErrorStream()) {
                byte[] b = new byte[4096];
                for (int n; i != null && (n = i.read(b)) > 0; ) lu.write(b, 0, n);
            }
            return new Reponse(code, lu.toString("UTF-8"));
        } finally {
            c.disconnect();
        }
    }

    /** Le compte ne permet plus d'envoyer quoi que ce soit. */
    static class Refus extends IOException {}

    private static class Reponse {

        final int code;
        final String texte;

        Reponse(int code, String texte) {
            this.code = code;
            this.texte = texte;
        }
    }
}
