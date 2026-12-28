package fr.tirasoumi.alpestopo;

import android.content.Context;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** La pression de l'air, une moyenne par seconde, pendant un enregistrement. Téléphone verrouillé, c'est le service du suivi GPS qui garde l'appli éveillée. */
@CapacitorPlugin(name = "Barometre")
public class Barometre extends Plugin implements SensorEventListener {

    private boolean actif;
    private double somme;
    private int nombre;
    private long envoi;

    @PluginMethod
    public void ecouter(PluginCall call) {
        SensorManager m = (SensorManager) getContext().getSystemService(Context.SENSOR_SERVICE);
        Sensor s = m.getDefaultSensor(Sensor.TYPE_PRESSURE);
        if (s != null && !actif) actif = m.registerListener(this, s, SensorManager.SENSOR_DELAY_NORMAL, new Handler(Looper.getMainLooper()));
        call.resolve(new JSObject().put("present", actif));
    }

    @PluginMethod
    public void arreter(PluginCall call) {
        couper();
        call.resolve();
    }

    private void couper() {
        if (actif) ((SensorManager) getContext().getSystemService(Context.SENSOR_SERVICE)).unregisterListener(this);
        actif = false;
        somme = nombre = 0;
    }

    @Override
    public void onSensorChanged(SensorEvent e) {
        float p = e.values[0];
        // Hors de ce qui existe de la mer au Mont-Blanc : capteur en défaut
        if (!(p > 400 && p < 1100)) return;
        somme += p;
        nombre++;
        long t = SystemClock.elapsedRealtime();
        if (t - envoi < 1000) return;
        notifyListeners("pression", new JSObject().put("p", somme / nombre));
        envoi = t;
        somme = nombre = 0;
    }

    @Override
    public void onAccuracyChanged(Sensor s, int precision) {}

    @Override
    protected void handleOnDestroy() {
        couper();
    }
}
