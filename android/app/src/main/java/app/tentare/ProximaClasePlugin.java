package app.tentare;

import android.content.Context;
import android.content.SharedPreferences;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Las próximas clases de la alumna, guardadas EN EL CELULAR para la página
 * «Sin conexión» (movil/www/index.html): sin red, la app las enseña en vez de
 * solo un error. Versión de Android de `ProximaClasePlugin.swift`, con el mismo
 * nombre (`ProximaClase`) y los mismos métodos, así que la web no distingue.
 *
 * Lo escribe `guardarClasesParaElWidget()` (lib/nativo/puente.ts) con lo que
 * arma lib/nativo/widget-clases.ts. Android todavía no tiene widget: solo lo
 * usa la página sin conexión.
 *
 * - Misma regla que iOS (`ProximasClasesAlmacen`): solo la versión 1 del
 *   contrato, y nada más viejo que 14 días (una clase de hace dos semanas
 *   sería peor que nada). La antigüedad se cuenta desde que se GUARDÓ aquí.
 * - Al cerrar sesión la web llama a `borrar`: no queda nada de la alumna.
 */
@CapacitorPlugin(name = "ProximaClase")
public class ProximaClasePlugin extends Plugin {

    /** Debe coincidir con `VERSION_WIDGET` (lib/nativo/widget-clases.ts). */
    static final int VERSION = 1;
    static final long CADUCIDAD_MS = 14L * 24 * 3600 * 1000;
    private static final String PREFS = "centra_proximas_clases";
    private static final String CLAVE_JSON = "json.v1";
    private static final String CLAVE_GUARDADO = "guardadoEn";

    /** `{ json: string }` con `{ version, actualizadoEn, clases: [...] }`. */
    @PluginMethod
    public void guardar(PluginCall call) {
        String json = call.getString("json");
        if (json == null || json.isEmpty()) {
            call.reject("Falta el json", "SIN_DATOS");
            return;
        }
        JSONObject leido;
        try {
            leido = new JSONObject(json);
            JSONArray clases = leido.getJSONArray("clases");
            if (leido.getInt("version") != VERSION) throw new IllegalArgumentException("versión");
            for (int i = 0; i < clases.length(); i++) {
                JSONObject c = clases.getJSONObject(i);
                c.getString("titulo");
                c.getString("inicio");
                c.getString("fin");
            }
        } catch (Exception e) {
            call.reject("Datos no válidos", "DATOS_NO_VALIDOS");
            return;
        }
        prefs(getContext()).edit()
            .putString(CLAVE_JSON, leido.toString())
            .putLong(CLAVE_GUARDADO, System.currentTimeMillis())
            .apply();
        call.resolve();
    }

    /** `{ json }` o `{ json: null }` si no hay nada, es de otra versión o está caducado. */
    @PluginMethod
    public void leer(PluginCall call) {
        SharedPreferences p = prefs(getContext());
        String json = p.getString(CLAVE_JSON, null);
        long guardado = p.getLong(CLAVE_GUARDADO, 0);
        JSObject r = new JSObject();
        boolean vigente = json != null && System.currentTimeMillis() - guardado < CADUCIDAD_MS;
        r.put("json", vigente ? json : JSONObject.NULL);
        call.resolve(r);
    }

    /** Al cerrar sesión: nada de la alumna se queda en el celular. */
    @PluginMethod
    public void borrar(PluginCall call) {
        prefs(getContext()).edit().clear().apply();
        call.resolve();
    }

    private static SharedPreferences prefs(Context ctx) {
        return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }
}
