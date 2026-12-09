package app.tentare;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.TimeZone;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Los avisos «tu clase empieza en 15 minutos», programados EN EL CELULAR: la
 * versión de Android de `AvisosLocalesPlugin.swift`, con el mismo nombre
 * (`AvisosLocales`) y los mismos métodos, así que la web no distingue.
 *
 * Lo llama `programarAvisosLocales()` (lib/nativo/puente.ts) con lo que arma
 * lib/nativo/avisos-locales.ts. Cada aviso es una alarma de `AlarmManager` que
 * dispara `AvisoClaseReceiver`: suena sin red y con la app cerrada.
 *
 * - NO pide permiso: usa el de los avisos que la alumna ya dio. Sin él no
 *   programa nada y contesta `programados: 0`, como iOS.
 * - Las alarmas pendientes se apuntan en `SharedPreferences` para poder
 *   quitarlas (una clase cancelada no puede avisar). Solo se tocan las nuestras.
 * - ⚠️ Android borra las alarmas al reiniciar el celular: se vuelven a programar
 *   la próxima vez que se abre la app (lo hace `useAvisosLocales` en cada apertura).
 * - Hora exacta si Android lo deja (`canScheduleExactAlarms`); si no, una alarma
 *   que puede llegar unos minutos tarde con el celular en reposo. No se pide el
 *   permiso de alarmas exactas: Google Play lo reserva a apps de alarma/calendario.
 */
@CapacitorPlugin(name = "AvisosLocales")
public class AvisosLocalesPlugin extends Plugin {

    /** Debe coincidir con `PREFIJO_AVISO_LOCAL` (lib/nativo/avisos-locales.ts). */
    static final String PREFIJO = "clase-local-";
    private static final int MAXIMO = 20;
    private static final String PREFS = "centra_avisos_locales";
    private static final String CLAVE_IDS = "ids";

    @PluginMethod
    public void programar(PluginCall call) {
        String json = call.getString("json");
        JSONArray avisos;
        try {
            avisos = new JSONObject(json == null ? "" : json).getJSONArray("avisos");
        } catch (Exception e) {
            call.reject("Datos no válidos para los avisos", "DATOS_NO_VALIDOS");
            return;
        }
        Context ctx = getContext();
        // Primero se quita lo nuestro de antes y después se programa lo vigente.
        cancelarTodos(ctx);
        JSObject r = new JSObject();
        if (!NotificationManagerCompat.from(ctx).areNotificationsEnabled()) {
            r.put("programados", 0);
            call.resolve(r);
            return;
        }
        AvisoClaseReceiver.crearCanal(ctx);
        AlarmManager alarmas = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        SimpleDateFormat formato = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US);
        formato.setTimeZone(TimeZone.getTimeZone("UTC"));
        long ahora = System.currentTimeMillis();
        Set<String> ids = new HashSet<>();
        int programados = 0;
        for (int i = 0; i < avisos.length() && programados < MAXIMO; i++) {
            try {
                JSONObject a = avisos.getJSONObject(i);
                String id = a.getString("id");
                if (!id.startsWith(PREFIJO)) continue;
                Date cuando = formato.parse(a.getString("cuando"));
                if (cuando == null || cuando.getTime() - ahora <= 1000) continue;
                PendingIntent pi = intentDe(ctx, id, a.getString("titulo"), a.getString("cuerpo"));
                boolean exacta = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarmas.canScheduleExactAlarms();
                if (exacta) {
                    alarmas.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cuando.getTime(), pi);
                } else {
                    alarmas.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cuando.getTime(), pi);
                }
                ids.add(id);
                programados++;
            } catch (Exception ignorado) {
                // Un aviso malformado no tumba a los demás.
            }
        }
        prefs(ctx).edit().putStringSet(CLAVE_IDS, ids).apply();
        r.put("programados", programados);
        call.resolve(r);
    }

    /** Al cerrar sesión o apagarlos: no queda ningún aviso de la alumna anterior. */
    @PluginMethod
    public void borrar(PluginCall call) {
        cancelarTodos(getContext());
        call.resolve();
    }

    private static SharedPreferences prefs(Context ctx) {
        return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private static void cancelarTodos(Context ctx) {
        AlarmManager alarmas = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        Set<String> ids = prefs(ctx).getStringSet(CLAVE_IDS, new HashSet<>());
        for (String id : ids) {
            PendingIntent pi = intentDe(ctx, id, null, null);
            alarmas.cancel(pi);
            pi.cancel();
        }
        prefs(ctx).edit().remove(CLAVE_IDS).apply();
    }

    /** El mismo `id` da el mismo PendingIntent (por el `requestCode` y la acción): así se puede cancelar. */
    private static PendingIntent intentDe(Context ctx, String id, String titulo, String cuerpo) {
        Intent i = new Intent(ctx, AvisoClaseReceiver.class);
        i.setAction("app.tentare.AVISO_CLASE." + id);
        if (titulo != null) i.putExtra(AvisoClaseReceiver.EXTRA_TITULO, titulo);
        if (cuerpo != null) i.putExtra(AvisoClaseReceiver.EXTRA_CUERPO, cuerpo);
        i.putExtra(AvisoClaseReceiver.EXTRA_ID, id);
        return PendingIntent.getBroadcast(ctx, id.hashCode(), i,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
