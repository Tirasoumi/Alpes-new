package fr.tirasoumi.alpestopo;

import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/**
 * Les sorties qu'une montre a rangées dans Santé Connect : activité, durée, distance, montée. Lecture seule, rien d'autre n'est demandé.
 * Android 14 et plus, où Santé Connect fait partie du téléphone. Ce que la montre écrit dépend de sa marque : ni descente ni tracé chez Garmin.
 */
@CapacitorPlugin(
    name = "Sante",
    permissions = { @Permission(alias = "sante", strings = { Sante.SORTIES, "android.permission.health.READ_DISTANCE", "android.permission.health.READ_ELEVATION_GAINED" }) }
)
public class Sante extends Plugin {

    static final String SORTIES = "android.permission.health.READ_EXERCISE";

    /** « absent », « granted », « denied », ou « default » si la question peut encore être posée. La distance et la montée peuvent être refusées à part. */
    @PluginMethod
    public void etat(PluginCall call) {
        String e = "absent";
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE && LectureSante.present(getContext()))
            e = getContext().checkSelfPermission(SORTIES) == PackageManager.PERMISSION_GRANTED ? "granted" : getPermissionState("sante") == PermissionState.DENIED ? "denied" : "default";
        call.resolve(new JSObject().put("etat", e));
    }

    @PluginMethod
    public void relier(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE) etat(call);
        else requestPermissionForAlias("sante", call, "repondu");
    }

    @PermissionCallback
    private void repondu(PluginCall call) {
        etat(call);
    }

    @PluginMethod
    public void lire(PluginCall call) {
        Double depuis = call.getDouble("depuis");
        if (depuis == null) call.reject("Demande incomplète", "INCOMPLETE");
        else if (Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE) call.reject("Santé Connect absent", "ABSENT");
        else LectureSante.lire(getContext(), depuis.longValue(), L -> call.resolve(new JSObject().put("sorties", L)), x -> call.reject("Lecture impossible", "ECHEC"));
    }

    /** La page d'Android où retirer ou rendre l'accès. */
    @PluginMethod
    public void reglages(PluginCall call) {
        try {
            getActivity().startActivity(new Intent("android.health.connect.action.MANAGE_HEALTH_PERMISSIONS").putExtra(Intent.EXTRA_PACKAGE_NAME, getContext().getPackageName()));
            call.resolve();
        } catch (RuntimeException e) {
            call.reject("Réglages introuvables", "ECHEC");
        }
    }
}
