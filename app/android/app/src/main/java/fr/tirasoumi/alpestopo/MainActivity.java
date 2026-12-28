package fr.tirasoumi.alpestopo;

import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    // Vrai si Android rouvre l'appli qu'il avait fermée : la demande de départ a déjà été traitée (Appareil)
    static boolean reprise;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        reprise = savedInstanceState != null;
        registerPlugin(Appareil.class);
        registerPlugin(Partage.class);
        registerPlugin(Barometre.class);
        registerPlugin(Sante.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // Bouton retour : ferme d'abord ce qui est ouvert dans la page, puis met l'appli en arrière-plan
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView web = getBridge() == null ? null : getBridge().getWebView();
                if (web == null) {
                    moveTaskToBack(true);
                    return;
                }
                web.evaluateJavascript("window.retour ? retour() : 'page'", v -> {
                    if ("true".equals(v)) return;
                    if (!"false".equals(v) && web.canGoBack()) web.goBack();
                    else moveTaskToBack(true);
                });
            }
        });
    }
}
