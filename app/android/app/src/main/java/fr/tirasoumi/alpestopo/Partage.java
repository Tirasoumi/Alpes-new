package fr.tirasoumi.alpestopo;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.location.LocationManager;
import androidx.core.content.ContextCompat;
import androidx.core.location.LocationManagerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/** Ce que la page peut demander au partage de position : commencer, couper, savoir où il en est. */
@CapacitorPlugin(
    name = "Partage",
    permissions = { @Permission(alias = "lieu", strings = { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION }) }
)
public class Partage extends Plugin {

    @PluginMethod
    public void demarrer(PluginCall call) {
        if (getPermissionState("lieu") == PermissionState.GRANTED) lancer(call);
        else requestPermissionForAlias("lieu", call, "repondu");
    }

    @PermissionCallback
    private void repondu(PluginCall call) {
        if (getPermissionState("lieu") == PermissionState.GRANTED) lancer(call);
        else call.reject("Localisation refusée", "REFUSE");
    }

    private void lancer(PluginCall call) {
        LocationManager m = (LocationManager) getContext().getSystemService(Context.LOCATION_SERVICE);
        if (!LocationManagerCompat.isLocationEnabled(m)) {
            call.reject("Localisation coupée", "COUPEE");
            return;
        }
        Double fin = call.getDouble("fin");
        for (String k : new String[] { "projet", "cle", "jeton", "u", "g", "nom" }) if (call.getString(k) == null || fin == null) {
            call.reject("Demande incomplète", "INCOMPLETE");
            return;
        }
        try {
            ContextCompat.startForegroundService(getContext(), PartageService.demande(getContext(), call.getString("projet"), call.getString("cle"), call.getString("jeton"),
                call.getString("u"), call.getString("g"), call.getString("nom"), fin.longValue()));
            call.resolve();
        } catch (RuntimeException e) {
            call.reject("Partage impossible", "ECHEC");
        }
    }

    @PluginMethod
    public void couper(PluginCall call) {
        if (PartageService.actif) getContext().startService(new Intent(getContext(), PartageService.class).setAction(PartageService.COUPER));
        call.resolve();
    }

    @PluginMethod
    public void etat(PluginCall call) {
        call.resolve(new JSObject().put("actif", PartageService.actif).put("g", PartageService.groupe).put("fin", PartageService.fin)
            .put("dernier", PartageService.dernier).put("la", PartageService.la).put("lo", PartageService.lo));
    }
}
