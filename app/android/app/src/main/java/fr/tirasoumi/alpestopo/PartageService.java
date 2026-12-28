package fr.tirasoumi.alpestopo;

import android.annotation.SuppressLint;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import androidx.core.app.NotificationCompat;
import com.google.android.gms.location.FusedLocationProviderClient;
import com.google.android.gms.location.LocationCallback;
import com.google.android.gms.location.LocationRequest;
import com.google.android.gms.location.LocationResult;
import com.google.android.gms.location.LocationServices;
import com.google.android.gms.location.Priority;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

/**
 * Partage ma position avec un groupe, téléphone verrouillé compris : une position par minute au plus, la dernière seulement.
 * Une notification reste affichée tant que le partage dure, avec un bouton pour couper. S'arrête tout seul à l'heure de fin.
 */
public class PartageService extends Service {

    static final String COUPER = "fr.tirasoumi.alpestopo.COUPER";
    private static final String CANAL = "partage";
    private static final int NOTE = 41207;
    private static final long MINUTE = 60000, IMMOBILE = 5 * MINUTE;

    // Lu par Partage pour le dire à la page
    static volatile boolean actif;
    static volatile String groupe = "";
    static volatile long fin, dernier;
    static volatile double la, lo;

    private final Handler main = new Handler(Looper.getMainLooper());
    private final ExecutorService fil = Executors.newSingleThreadExecutor();
    private FusedLocationProviderClient gps;
    private Envoi envoi;
    private Location envoyee;
    private final Runnable terme = () -> finir(true);
    private final LocationCallback recu = new LocationCallback() {
        @Override
        public void onLocationResult(LocationResult r) {
            Location l = r.getLastLocation();
            if (l != null) placer(l);
        }
    };

    static Intent demande(Context c, String projet, String cle, String jeton, String u, String g, String nom, long fin) {
        return new Intent(c, PartageService.class)
            .putExtra("projet", projet).putExtra("cle", cle).putExtra("jeton", jeton)
            .putExtra("u", u).putExtra("g", g).putExtra("nom", nom).putExtra("fin", fin);
    }

    @Override
    public IBinder onBind(Intent i) {
        return null;
    }

    @Override
    public int onStartCommand(Intent i, int drapeaux, int id) {
        if (i == null || COUPER.equals(i.getAction())) {
            finir(true);
            return START_NOT_STICKY;
        }
        arreterGps();
        groupe = i.getStringExtra("g");
        fin = i.getLongExtra("fin", 0);
        dernier = 0;
        envoyee = null;
        envoi = new Envoi(i.getStringExtra("projet"), i.getStringExtra("cle"), i.getStringExtra("jeton"), groupe, i.getStringExtra("u"));
        try {
            Notification n = notification(i.getStringExtra("nom"));
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) startForeground(NOTE, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION);
            else startForeground(NOTE, n);
            if (fin <= System.currentTimeMillis()) {
                finir(true);
                return START_NOT_STICKY;
            }
            suivre();
        } catch (RuntimeException e) {
            // Localisation refusée, ou relance interdite par Android en arrière-plan : on s'arrête franchement
            finir(false);
            return START_NOT_STICKY;
        }
        actif = true;
        main.removeCallbacks(terme);
        main.postDelayed(terme, fin - System.currentTimeMillis());
        // Si Android tue l'appli faute de mémoire, il relance le partage avec la même demande
        return START_REDELIVER_INTENT;
    }

    @SuppressLint("MissingPermission")
    private void suivre() {
        gps = LocationServices.getFusedLocationProviderClient(this);
        LocationRequest q = new LocationRequest.Builder(Priority.PRIORITY_HIGH_ACCURACY, MINUTE).setMinUpdateIntervalMillis(MINUTE - 10000).build();
        gps.requestLocationUpdates(q, recu, Looper.getMainLooper());
    }

    private void arreterGps() {
        if (gps != null) gps.removeLocationUpdates(recu);
        gps = null;
    }

    private void placer(Location l) {
        long t = System.currentTimeMillis();
        if (t >= fin) {
            finir(true);
            return;
        }
        if (!l.hasAccuracy() || l.getAccuracy() > 500) return;
        // Sans bouger, une position toutes les cinq minutes suffit : moins de batterie, moins d'envois
        if (envoyee != null && t - dernier < IMMOBILE - 5000 && envoyee.distanceTo(l) < Math.max(40, l.getAccuracy())) return;
        Envoi e = envoi;
        eveille(() -> {
            int code = e.poser(l.getLatitude(), l.getLongitude(), Math.round(l.getAccuracy()), fin);
            if (code == 200) main.post(() -> {
                envoyee = l;
                dernier = t;
                la = l.getLatitude();
                lo = l.getLongitude();
            });
            // Retiré du groupe, ou groupe supprimé
            else if (code == 403 || code == 404) main.post(() -> finir(false));
        });
    }

    private interface Tache {
        void faire() throws Exception;
    }

    /** Le processeur reste éveillé le temps de l'envoi, trente secondes au plus. */
    private void eveille(Tache f) {
        PowerManager.WakeLock v = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "grossecarte:partage");
        v.acquire(30000);
        fil.execute(() -> {
            try {
                f.faire();
            } catch (Envoi.Refus x) {
                main.post(() -> finir(false));
            } catch (Exception x) {
                // Pas de réseau : la prochaine position suivra
            } finally {
                if (v.isHeld()) v.release();
            }
        });
    }

    /** Arrête tout. effacer : retire aussi la position du groupe. Sans réseau, les règles la rendent illisible à l'heure de fin. */
    private void finir(boolean effacer) {
        actif = false;
        arreterGps();
        main.removeCallbacks(terme);
        Envoi e = envoi;
        envoi = null;
        if (effacer && e != null) eveille(() -> {
            try {
                e.effacer();
            } finally {
                main.post(this::partir);
            }
        });
        else partir();
    }

    private void partir() {
        if (actif) return; // un nouveau partage a démarré entre-temps
        stopForeground(STOP_FOREGROUND_REMOVE);
        stopSelf();
    }

    private Notification notification(String nom) {
        getSystemService(NotificationManager.class).createNotificationChannel(new NotificationChannel(CANAL, "Partage de position", NotificationManager.IMPORTANCE_LOW));
        int f = PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT;
        PendingIntent ouvrir = PendingIntent.getActivity(this, 1, new Intent(this, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP), f);
        PendingIntent couper = PendingIntent.getService(this, 2, new Intent(this, PartageService.class).setAction(COUPER), f);
        String heure = new java.text.SimpleDateFormat("H 'h' mm", java.util.Locale.FRANCE).format(new java.util.Date(fin));
        return new NotificationCompat.Builder(this, CANAL)
            .setSmallIcon(R.drawable.ic_partage)
            .setColor(getColor(R.color.marque))
            .setContentTitle("Position partagée avec « " + nom + " »")
            .setContentText("Jusqu’à " + heure + ". Le groupe voit ta dernière position.")
            .setContentIntent(ouvrir)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .addAction(0, "Couper", couper)
            .build();
    }

    @Override
    public void onDestroy() {
        actif = false;
        arreterGps();
        main.removeCallbacks(terme);
        fil.shutdown();
        try {
            fil.awaitTermination(1, TimeUnit.SECONDS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
        super.onDestroy();
    }
}
