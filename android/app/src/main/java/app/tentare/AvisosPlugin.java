package app.tentare;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * ¿Esta APK lleva Firebase (`google-services.json` al compilar)? Sin él,
 * `PushNotifications.register()` tumba la app, así que la web lo pregunta antes
 * (`hayFirebaseEnAndroid`, lib/nativo/puente.ts). Ver docs/APP-ANDROID.md.
 */
@CapacitorPlugin(name = "CentraAvisos")
public class AvisosPlugin extends Plugin {

    @PluginMethod
    public void disponible(PluginCall call) {
        JSObject r = new JSObject();
        r.put("disponible", BuildConfig.CON_FCM);
        call.resolve(r);
    }
}
