package fr.tirasoumi.alpestopo;

import android.annotation.SuppressLint;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Intent;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;
import java.util.Map;

/**
 * Affiche l'annonce d'une sortie proposée ou annulée dans un groupe, appli fermée comprise. Le message vient de notifications/Code.js :
 * t, le titre ; c, le texte ; g et s, le groupe et la sortie à ouvrir. L'adresse du téléphone est gérée par la page (45-notifications.js).
 */
public class Messages extends FirebaseMessagingService {

    static final String SORTIE = "sortie";
    private static final String CANAL = "sorties";

    @Override
    @SuppressLint("MissingPermission") // sans l'autorisation, Android n'affiche rien : areNotificationsEnabled le dit
    public void onMessageReceived(RemoteMessage m) {
        NotificationManagerCompat n = NotificationManagerCompat.from(this);
        if (!n.areNotificationsEnabled()) return;
        n.createNotificationChannel(new NotificationChannel(CANAL, "Sorties de mes groupes", NotificationManager.IMPORTANCE_HIGH));
        Map<String, String> d = m.getData();
        String g = d.get("g"), s = d.get("s"), titre = d.get("t"), texte = d.get("c");
        Intent i = new Intent(this, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        boolean lien = g != null && s != null && g.matches("\\w{1,40}") && s.matches("\\w{1,40}");
        if (lien) i.putExtra(SORTIE, g + "/" + s);
        String sujet = lien ? s : "groupe";
        // Une annonce par sortie : l'annulation remplace la proposition
        n.notify(sujet, 1, new NotificationCompat.Builder(this, CANAL)
            .setSmallIcon(R.drawable.ic_partage)
            .setColor(getColor(R.color.marque))
            .setContentTitle(titre == null ? "GROSSECARTE" : titre)
            .setContentText(texte == null ? "Du nouveau dans un de tes groupes." : texte)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(texte == null ? "Du nouveau dans un de tes groupes." : texte))
            .setContentIntent(PendingIntent.getActivity(this, sujet.hashCode(), i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT))
            .setAutoCancel(true)
            .build());
    }
}
