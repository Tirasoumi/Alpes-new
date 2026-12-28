package fr.tirasoumi.alpestopo;

import android.content.Context;
import android.content.pm.PackageManager;
import android.health.connect.AggregateRecordsRequest;
import android.health.connect.AggregateRecordsResponse;
import android.health.connect.HealthConnectException;
import android.health.connect.HealthConnectManager;
import android.health.connect.ReadRecordsRequestUsingFilters;
import android.health.connect.ReadRecordsResponse;
import android.health.connect.TimeInstantRangeFilter;
import android.health.connect.datatypes.AggregationType;
import android.health.connect.datatypes.DataOrigin;
import android.health.connect.datatypes.DistanceRecord;
import android.health.connect.datatypes.ElevationGainedRecord;
import android.health.connect.datatypes.ExerciseSessionRecord;
import android.health.connect.datatypes.ExerciseSessionType;
import android.health.connect.datatypes.units.Length;
import android.os.Build;
import android.os.OutcomeReceiver;
import androidx.annotation.RequiresApi;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executor;
import java.util.function.Consumer;

/** À part de Sante : les vieux Android n'ont pas ces classes, et ne doivent pas avoir à les chercher. */
@RequiresApi(Build.VERSION_CODES.UPSIDE_DOWN_CAKE)
final class LectureSante {

    private LectureSante() {}

    static boolean present(Context c) {
        return c.getSystemService(HealthConnectManager.class) != null;
    }

    /** Ce que la page sait classer. Santé Connect ne distingue ni le ski de piste du ski de rando, ni les vélos : la page le demande. */
    private static String genre(int type) {
        switch (type) {
            case ExerciseSessionType.EXERCISE_SESSION_TYPE_SKIING:
            case ExerciseSessionType.EXERCISE_SESSION_TYPE_SNOWBOARDING:
                return "ski";
            case ExerciseSessionType.EXERCISE_SESSION_TYPE_SNOWSHOEING:
                return "raq";
            case ExerciseSessionType.EXERCISE_SESSION_TYPE_HIKING:
                return "rando";
            case ExerciseSessionType.EXERCISE_SESSION_TYPE_RUNNING:
                return "course";
            case ExerciseSessionType.EXERCISE_SESSION_TYPE_BIKING:
                return "velo";
            case ExerciseSessionType.EXERCISE_SESSION_TYPE_OTHER_WORKOUT:
            case ExerciseSessionType.EXERCISE_SESSION_TYPE_UNKNOWN:
                return "autre";
            default:
                return null;
        }
    }

    static void lire(Context c, long depuis, Consumer<JSArray> suite, Consumer<Exception> echec) {
        HealthConnectManager m = c.getSystemService(HealthConnectManager.class);
        if (m == null) {
            echec.accept(null);
            return;
        }
        Executor ici = c.getMainExecutor();
        try {
            m.readRecords(
                new ReadRecordsRequestUsingFilters.Builder<>(ExerciseSessionRecord.class)
                    .setTimeRangeFilter(new TimeInstantRangeFilter.Builder().setStartTime(Instant.ofEpochMilli(depuis)).setEndTime(Instant.now()).build())
                    .setAscending(false)
                    .setPageSize(200)
                    .build(),
                ici,
                new OutcomeReceiver<ReadRecordsResponse<ExerciseSessionRecord>, HealthConnectException>() {
                    @Override
                    public void onResult(ReadRecordsResponse<ExerciseSessionRecord> r) {
                        completer(c, m, ici, r.getRecords(), suite);
                    }

                    @Override
                    public void onError(HealthConnectException e) {
                        echec.accept(e);
                    }
                }
            );
        } catch (RuntimeException e) {
            // Accès retiré entre-temps
            echec.accept(e);
        }
    }

    private static void completer(Context c, HealthConnectManager m, Executor ici, List<ExerciseSessionRecord> S, Consumer<JSArray> suite) {
        List<CompletableFuture<Void>> attente = new ArrayList<>();
        JSArray L = new JSArray();
        for (ExerciseSessionRecord s : S) {
            String genre = genre(s.getExerciseType());
            if (genre == null) continue;
            JSObject o = new JSObject()
                .put("id", s.getMetadata().getId())
                .put("genre", genre)
                .put("t0", s.getStartTime().toEpochMilli())
                .put("t1", s.getEndTime().toEpochMilli())
                .put("nom", s.getTitle() == null ? "" : s.getTitle().toString())
                .put("source", source(c, s.getMetadata().getDataOrigin().getPackageName()));
            L.put(o);
            attente.add(mesurer(c, m, ici, s, DistanceRecord.DISTANCE_TOTAL, "android.permission.health.READ_DISTANCE", o, "d"));
            attente.add(mesurer(c, m, ici, s, ElevationGainedRecord.ELEVATION_GAINED_TOTAL, "android.permission.health.READ_ELEVATION_GAINED", o, "u"));
        }
        CompletableFuture.allOf(attente.toArray(new CompletableFuture[0])).thenRun(() -> suite.accept(L));
    }

    /** Une mesure en mètres sur la durée de la sortie, venue de la même appli. Absente ou refusée : la clé manque, on n'invente pas de zéro. */
    private static CompletableFuture<Void> mesurer(Context c, HealthConnectManager m, Executor ici, ExerciseSessionRecord s, AggregationType<Length> quoi, String droit, JSObject o, String cle) {
        CompletableFuture<Void> f = new CompletableFuture<>();
        if (c.checkSelfPermission(droit) != PackageManager.PERMISSION_GRANTED || !s.getEndTime().isAfter(s.getStartTime())) {
            f.complete(null);
            return f;
        }
        try {
            m.aggregate(
                new AggregateRecordsRequest.Builder<Length>(new TimeInstantRangeFilter.Builder().setStartTime(s.getStartTime()).setEndTime(s.getEndTime()).build())
                    .addAggregationType(quoi)
                    .addDataOriginsFilter(new DataOrigin.Builder().setPackageName(s.getMetadata().getDataOrigin().getPackageName()).build())
                    .build(),
                ici,
                new OutcomeReceiver<AggregateRecordsResponse<Length>, HealthConnectException>() {
                    @Override
                    public void onResult(AggregateRecordsResponse<Length> r) {
                        Length v = r.get(quoi);
                        if (v != null) o.put(cle, Math.round(v.getInMeters()));
                        f.complete(null);
                    }

                    @Override
                    public void onError(HealthConnectException e) {
                        // Lecture ratée, pas mesure absente : la page attendra au lieu d'ajouter une sortie incomplète
                        o.put("rate", true);
                        f.complete(null);
                    }
                }
            );
        } catch (RuntimeException e) {
            o.put("rate", true);
            f.complete(null);
        }
        return f;
    }

    private static String source(Context c, String paquet) {
        try {
            PackageManager p = c.getPackageManager();
            return p.getApplicationLabel(p.getApplicationInfo(paquet, 0)).toString();
        } catch (PackageManager.NameNotFoundException e) {
            // Android ne nous dit pas le nom des applis que nous n'avons pas déclarées
            return paquet.startsWith("com.garmin") ? "Garmin Connect" : "";
        }
    }
}
