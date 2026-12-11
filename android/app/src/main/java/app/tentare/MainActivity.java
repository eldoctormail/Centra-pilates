package app.tentare;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(ServidorPlugin.class);
        registerPlugin(AvisosPlugin.class);
        registerPlugin(AvisosLocalesPlugin.class);
        registerPlugin(ProximaClasePlugin.class);
        registerPlugin(BloqueoPlugin.class);
        // Solo la APK de PRUEBA (debug) deja elegir el servidor desde el celular.
        // La de la tienda (release) abre siempre la dirección con la que se compiló.
        if (BuildConfig.DEBUG) {
            config = ServidorPlugin.configuracion(this);
        }
        super.onCreate(savedInstanceState);
    }
}
