package fr.tirasoumi.alpestopo;

import android.Manifest;
import android.os.Build;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/** Demande l'autorisation d'afficher la notification du suivi GPS (Android 13 et plus). */
@CapacitorPlugin(
    name = "Appareil",
    permissions = { @Permission(alias = "notif", strings = { Manifest.permission.POST_NOTIFICATIONS }) }
)
public class Appareil extends Plugin {

    @PluginMethod
    public void notifications(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU || getPermissionState("notif") == PermissionState.GRANTED) call.resolve();
        else requestPermissionForAlias("notif", call, "fini");
    }

    @PermissionCallback
    private void fini(PluginCall call) {
        call.resolve();
    }
}
