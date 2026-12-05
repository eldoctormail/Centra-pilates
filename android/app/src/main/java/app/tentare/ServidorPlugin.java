package app.tentare;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import com.getcapacitor.CapConfig;
import com.getcapacitor.JSObject;
import com.getcapacitor.Logger;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * La dirección del servidor de la APK de PRUEBA, elegida desde el celular
 * (docs/APP-ANDROID.md). Así no hay que recompilar cada vez que cambia la IP.
 *
 * Se guarda en el aparato. Al arrancar, MainActivity arma la configuración de
 * Capacitor con ella (`configuracion`); sin dirección guardada no se abre ningún
 * servidor y se ve la página empaquetada (movil/www/index.html), que pide una.
 * Esa misma página, cuando el servidor no contesta, ofrece «Cambiar servidor».
 *
 * Solo en debug: en release `editable` es false, `guardar` y `borrar` se
 * niegan y MainActivity ni lee lo guardado.
 */
@CapacitorPlugin(name = "Servidor")
public class ServidorPlugin extends Plugin {

    private static final String PREFS = "centra_servidor";
    private static final String CLAVE = "origen";
    private static final Pattern ORIGEN = Pattern.compile("^https?://[A-Za-z0-9.\\-]+(:[0-9]{1,5})?$");

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private static JSONObject configDeAssets(Context c) throws Exception {
        try (InputStream in = c.getAssets().open("capacitor.config.json")) {
            ByteArrayOutputStream buf = new ByteArrayOutputStream();
            byte[] b = new byte[8192];
            int n;
            while ((n = in.read(b)) > 0) buf.write(b, 0, n);
            return new JSONObject(buf.toString(StandardCharsets.UTF_8.name()));
        }
    }

    /** El origen con el que se compiló la APK (`server.url` sin `/app`), o null. */
    private static String origenCompilado(Context c) {
        try {
            JSONObject server = configDeAssets(c).optJSONObject("server");
            String url = server == null ? null : server.optString("url", null);
            if (url == null || url.isEmpty()) return null;
            Uri u = Uri.parse(url);
            return u.getScheme() + "://" + u.getEncodedAuthority();
        } catch (Exception e) {
            return null;
        }
    }

    /** La configuración de Capacitor con el servidor guardado (o sin servidor, si no hay). */
    public static CapConfig configuracion(Context c) {
        try {
            JSONObject json = configDeAssets(c);
            JSONObject server = json.optJSONObject("server");
            if (server == null) {
                server = new JSONObject();
                json.put("server", server);
            }
            String origen = prefs(c).getString(CLAVE, null);
            if (origen != null) {
                server.put("url", origen + "/app");
                server.put("allowNavigation", new JSONArray().put(Uri.parse(origen).getHost()));
                server.put("cleartext", origen.startsWith("http://"));
            } else {
                server.remove("url");
            }
            File dir = new File(c.getFilesDir(), "servidor");
            if (!dir.exists() && !dir.mkdirs()) throw new IllegalStateException("sin carpeta");
            try (FileOutputStream out = new FileOutputStream(new File(dir, "capacitor.config.json"))) {
                out.write(json.toString().getBytes(StandardCharsets.UTF_8));
            }
            return CapConfig.loadFromFile(c, dir.getAbsolutePath());
        } catch (Exception e) {
            Logger.error("Servidor: no se pudo armar la configuración, uso la compilada", e);
            return CapConfig.loadDefault(c);
        }
    }

    @PluginMethod
    public void leer(PluginCall call) {
        JSObject r = new JSObject();
        r.put("editable", BuildConfig.DEBUG);
        r.put("url", BuildConfig.DEBUG ? prefs(getContext()).getString(CLAVE, null) : null);
        r.put("porDefecto", origenCompilado(getContext()));
        call.resolve(r);
    }

    @PluginMethod
    public void guardar(PluginCall call) {
        if (!BuildConfig.DEBUG) {
            call.reject("Solo en la app de prueba");
            return;
        }
        String url = call.getString("url", "").trim().replaceAll("/+$", "");
        if (!ORIGEN.matcher(url).matches()) {
            call.reject("Escribila como http://192.168.0.10:3000");
            return;
        }
        prefs(getContext()).edit().putString(CLAVE, url).commit();
        call.resolve();
        reiniciar();
    }

    @PluginMethod
    public void borrar(PluginCall call) {
        if (!BuildConfig.DEBUG) {
            call.reject("Solo en la app de prueba");
            return;
        }
        prefs(getContext()).edit().remove(CLAVE).commit();
        call.resolve();
        reiniciar();
    }

    /** Vuelve a crear la pantalla, que arma Capacitor otra vez con la dirección nueva. */
    private void reiniciar() {
        getActivity().runOnUiThread(() -> getActivity().recreate());
    }
}
