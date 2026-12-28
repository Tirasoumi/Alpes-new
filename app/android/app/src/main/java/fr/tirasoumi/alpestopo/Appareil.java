package fr.tirasoumi.alpestopo;

import android.Manifest;
import android.content.ComponentName;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.provider.OpenableColumns;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.FileProvider;
import androidx.core.content.IntentCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import com.google.firebase.messaging.FirebaseMessaging;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

/** Notifications du téléphone, et ce qui ouvre l'appli de l'extérieur : une annonce touchée, un fichier GPX. */
@CapacitorPlugin(
    name = "Appareil",
    permissions = { @Permission(alias = "notif", strings = { Manifest.permission.POST_NOTIFICATIONS }) }
)
public class Appareil extends Plugin {

    // La page refuse au-delà de 25 Mo : inutile de copier davantage
    private static final int TROP = 25_000_001;

    // ----- Notifications -----

    /** Rend « granted », « denied », ou « default » si la question peut encore être posée, comme dans un navigateur. */
    @PluginMethod
    public void permission(PluginCall call) {
        call.resolve(new JSObject().put("etat", etat()));
    }

    private String etat() {
        if (NotificationManagerCompat.from(getContext()).areNotificationsEnabled()) return "granted";
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return "denied";
        PermissionState p = getPermissionState("notif");
        return p == PermissionState.PROMPT || p == PermissionState.PROMPT_WITH_RATIONALE ? "default" : "denied";
    }

    /** Demande l'autorisation d'afficher des notifications (Android 13 et plus). */
    @PluginMethod
    public void notifications(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU || getPermissionState("notif") == PermissionState.GRANTED) permission(call);
        else requestPermissionForAlias("notif", call, "fini");
    }

    @PermissionCallback
    private void fini(PluginCall call) {
        permission(call);
    }

    /** L'adresse de ce téléphone pour Firebase. Créée seulement ici, donc seulement pour qui l'a demandé (voir le manifeste). */
    @PluginMethod
    @SuppressWarnings("deprecation")
    public void adresse(PluginCall call) {
        FirebaseMessaging.getInstance().getToken().addOnCompleteListener(t -> {
            if (t.isSuccessful() && t.getResult() != null) call.resolve(new JSObject().put("adresse", t.getResult()));
            else call.reject("Adresse indisponible", "ADRESSE");
        });
    }

    @PluginMethod
    @SuppressWarnings("deprecation")
    public void oublier(PluginCall call) {
        FirebaseMessaging.getInstance().deleteToken().addOnCompleteListener(t -> call.resolve());
    }

    // ----- Ouverture depuis l'extérieur -----

    /** Appelé au démarrage et à chaque retour. L'événement attend que la page écoute. */
    @Override
    protected void handleOnNewIntent(Intent i) {
        // Appli rouverte par Android ou depuis les applis récentes : l'ancienne demande a déjà été traitée
        if (i == null || (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0 || MainActivity.reprise && i == getActivity().getIntent()) return;
        String sortie = i.getStringExtra(Messages.SORTIE);
        if (sortie != null) {
            arrive(new JSObject().put("sortie", sortie));
            return;
        }
        // Santé Connect demande à quoi servent les données : le site répond, dans le navigateur, pour ne pas couper un enregistrement en cours
        if ("android.intent.action.VIEW_PERMISSION_USAGE".equals(i.getAction())) {
            try {
                getActivity().startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://tirasoumi.github.io/Alpes-new/confidentialite.html")));
            } catch (RuntimeException e) {
                // Aucun navigateur : la même page est dans Profil, Réglages
            }
            return;
        }
        Uri u = Intent.ACTION_VIEW.equals(i.getAction()) ? i.getData()
            : Intent.ACTION_SEND.equals(i.getAction()) ? IntentCompat.getParcelableExtra(i, Intent.EXTRA_STREAM, Uri.class) : null;
        // « content » seulement, et pas les nôtres : une autre appli ne doit pas nous faire lire nos propres fichiers
        if (u == null || !"content".equals(u.getScheme()) || u.getAuthority() == null || u.getAuthority().contains(getContext().getPackageName())) return;
        getBridge().execute(() -> recevoir(u));
    }

    private void arrive(JSObject o) {
        notifyListeners("arrivee", o, true);
    }

    /** Copie le fichier reçu dans le cache : la page le lit ensuite elle-même. */
    private void recevoir(Uri u) {
        File f = new File(getContext().getCacheDir(), "recu.gpx");
        try (InputStream e = getContext().getContentResolver().openInputStream(u); OutputStream s = new FileOutputStream(f)) {
            if (e == null) throw new IOException("vide");
            byte[] b = new byte[65536];
            int total = 0;
            for (int n; total < TROP && (n = e.read(b)) > 0; total += n) s.write(b, 0, n);
            arrive(new JSObject().put("fichier", Uri.fromFile(f).toString()).put("nom", nom(u)));
        } catch (IOException | RuntimeException x) {
            arrive(new JSObject().put("echec", true));
        }
    }

    private String nom(Uri u) {
        try (Cursor c = getContext().getContentResolver().query(u, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) {
            if (c != null && c.moveToFirst() && c.getString(0) != null) return c.getString(0);
        } catch (RuntimeException x) {
            // Certaines applis ne donnent pas de nom
        }
        return "Tracé importé.gpx";
    }

    /** « Ouvrir avec » pour un GPX du cache : Garmin Connect n'est que là, pas dans la liste de partage. */
    @PluginMethod
    public void ouvrirAvec(PluginCall call) {
        String chemin = call.getString("uri");
        try {
            Uri u = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", new File(Uri.parse(chemin).getPath()));
            Intent voir = new Intent(Intent.ACTION_VIEW).setDataAndType(u, "application/gpx+xml").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getActivity().startActivity(Intent.createChooser(voir, call.getString("titre", "Ouvrir avec"))
                .putExtra(Intent.EXTRA_EXCLUDE_COMPONENTS, new ComponentName[] { new ComponentName(getContext(), MainActivity.class) }));
            call.resolve();
        } catch (RuntimeException e) {
            call.reject("Ouverture impossible", "ECHEC");
        }
    }
}
