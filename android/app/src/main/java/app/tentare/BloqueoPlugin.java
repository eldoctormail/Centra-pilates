package app.tentare;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.res.ColorStateList;
import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Build;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Bloqueo opcional de la app con la huella, el rostro o el bloqueo de pantalla
 * del celular. Versión de Android de `BloqueoPlugin.swift`, con el mismo nombre
 * (`Bloqueo`) y los mismos métodos, así que la web no distingue.
 *
 * Es del DISPOSITIVO, no de la cuenta: se guarda en `SharedPreferences` y lo
 * aplica el celular, sin depender de la web ni de la red. La web solo enciende
 * y apaga el interruptor (Perfil → Preferencias) y lo apaga al cerrar sesión.
 *
 * - Activarlo y quitarlo exige autenticarse (si no, te puedes dejar encerrada
 *   fuera de tu propia app, u otra persona con el celular podría quitarlo).
 * - `BIOMETRIC_WEAK | DEVICE_CREDENTIAL`: si la huella falla o no está
 *   configurada, Android ofrece el PIN, patrón o contraseña. Nunca queda sin
 *   salida. Es la única combinación con credencial que vale desde Android 7.
 * - Con el bloqueo encendido, la pantalla se tapa en cuanto la app deja de
 *   estar delante, la vista previa de «Recientes» va sin captura (Android 13+),
 *   y se pide desbloquear al volver pasados `GRACIA_MS` y al abrirla en frío.
 * - ⚠️ Una vez bloqueada, SOLO autenticarse la desbloquea (estado `bloqueada`
 *   aparte del tiempo fuera), como en iOS.
 * - ⚠️ Se pide UNA vez por apertura o por vuelta; si cancela, queda el botón
 *   «Desbloquear». El PIN de Android abre otra pantalla, que pausa y para la
 *   app: mientras se pide (`pidiendo`) nada de eso cuenta como «salió».
 */
@CapacitorPlugin(name = "Bloqueo")
public class BloqueoPlugin extends Plugin {

    private static final String PREFS = "centra_bloqueo";
    private static final String CLAVE = "activo";
    /** Tiempo fuera de la app que se perdona (contestar un mensaje y volver). */
    private static final long GRACIA_MS = 30_000;
    private static final int AUTENTICADORES =
        BiometricManager.Authenticators.BIOMETRIC_WEAK | BiometricManager.Authenticators.DEVICE_CREDENTIAL;

    private FrameLayout cubierta;
    private Button botonReintentar;
    private long salioEn = 0;
    private boolean pidiendo = false;
    /** Tapada hasta que se autentique. */
    private boolean bloqueada = false;
    /** La próxima vez que la app vuelva delante y esté bloqueada, se pide sin tocar nada. */
    private boolean pedirAlVolver = false;

    @Override
    public void load() {
        // Apertura en frío: tapada desde el principio; se pide en `handleOnResume`.
        apagarSiYaNoHayBloqueo();
        if (activo()) {
            bloqueada = true;
            pedirAlVolver = true;
            getActivity().runOnUiThread(() -> {
                mostrarCubierta();
                ocultarDeRecientes(true);
            });
        }
    }

    // ─── Lo que llama la web ──────────────────────────────────────────────

    /** `{ disponible, tipo, activo }`. */
    @PluginMethod
    public void estado(PluginCall call) {
        boolean ok = disponible();
        JSObject r = new JSObject();
        r.put("disponible", ok);
        r.put("tipo", tipo());
        r.put("activo", activo() && ok);
        call.resolve(r);
    }

    /** `{ activo: boolean, sinPedir?: boolean }`. Encender y apagar piden autenticarse. */
    @PluginMethod
    public void activar(PluginCall call) {
        boolean quiere = Boolean.TRUE.equals(call.getBoolean("activo", false));
        if (!disponible()) {
            call.reject("Este celular no tiene bloqueo de pantalla", "NO_DISPONIBLE");
            return;
        }
        // Al cerrar sesión la web lo apaga sin pedir nada: ya no hay cuenta que proteger.
        if (!quiere && Boolean.TRUE.equals(call.getBoolean("sinPedir", false))) {
            guardar(false);
            getActivity().runOnUiThread(this::soltar);
            JSObject r = new JSObject();
            r.put("activo", false);
            call.resolve(r);
            return;
        }
        getActivity().runOnUiThread(() ->
            pedir(quiere ? "Activar el bloqueo de la app" : "Quitar el bloqueo de la app", ok -> {
                if (ok) {
                    guardar(quiere);
                    // Acaba de autenticarse: ni queda tapada ni arrastra el tiempo fuera.
                    soltar();
                }
                JSObject r = new JSObject();
                r.put("activo", activo());
                call.resolve(r);
            })
        );
    }

    // ─── Ciclo de vida ────────────────────────────────────────────────────

    @Override
    protected void handleOnPause() {
        if (!activo() || pidiendo) return;
        mostrarCubierta();
    }

    @Override
    protected void handleOnStop() {
        if (!activo() || pidiendo) return;
        if (bloqueada) {
            // Se fue sin desbloquear: al volver se le vuelve a pedir.
            pedirAlVolver = true;
        } else {
            salioEn = System.currentTimeMillis();
        }
    }

    @Override
    protected void handleOnResume() {
        apagarSiYaNoHayBloqueo();
        if (!activo()) {
            soltar();
            return;
        }
        if (pidiendo) return;
        long fuera = salioEn == 0 ? 0 : System.currentTimeMillis() - salioEn;
        salioEn = 0;
        if (fuera >= GRACIA_MS) {
            bloqueada = true;
            pedirAlVolver = true;
        }
        if (!bloqueada) {
            quitarCubierta();
            return;
        }
        if (pedirAlVolver) {
            taparYPedir();
        } else {
            mostrarCubierta();
            mostrarBotonReintentar();
        }
    }

    // ─── Estado guardado ──────────────────────────────────────────────────

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private boolean activo() {
        return prefs().getBoolean(CLAVE, false);
    }

    private void guardar(boolean valor) {
        prefs().edit().putBoolean(CLAVE, valor).apply();
        ocultarDeRecientes(valor);
    }

    /**
     * Si la alumna quitó el bloqueo de pantalla del celular (o borró sus huellas y
     * no tiene código) con el bloqueo de la app encendido, ya no hay con qué
     * desbloquearla: el pedido falla siempre y la cubierta no se iría nunca (solo
     * borrando los datos de la app). Sin bloqueo del celular este no protege nada,
     * así que se apaga, igual que `estado` ya lo informa apagado a la web.
     */
    private void apagarSiYaNoHayBloqueo() {
        if (activo() && !disponible()) guardar(false);
    }

    private boolean disponible() {
        return BiometricManager.from(getContext()).canAuthenticate(AUTENTICADORES) == BiometricManager.BIOMETRIC_SUCCESS;
    }

    /** `biometría` si hay huella o rostro configurados; si no, el bloqueo de pantalla (`código`). */
    private String tipo() {
        boolean bio = BiometricManager.from(getContext())
            .canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_WEAK) == BiometricManager.BIOMETRIC_SUCCESS;
        return bio ? "biometría" : "código";
    }

    private void ocultarDeRecientes(boolean ocultar) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            getActivity().runOnUiThread(() -> getActivity().setRecentsScreenshotEnabled(!ocultar));
        }
    }

    // ─── Autenticación ────────────────────────────────────────────────────

    private interface AlTerminar {
        void con(boolean ok);
    }

    /** En el hilo principal. Contesta UNA vez: bien, o cancelado/error. */
    private void pedir(String motivo, AlTerminar alTerminar) {
        AppCompatActivity actividad = getActivity();
        pidiendo = true;
        BiometricPrompt prompt = new BiometricPrompt(actividad, ContextCompat.getMainExecutor(actividad),
            new BiometricPrompt.AuthenticationCallback() {
                @Override
                public void onAuthenticationSucceeded(@NonNull BiometricPrompt.AuthenticationResult result) {
                    pidiendo = false;
                    alTerminar.con(true);
                }

                @Override
                public void onAuthenticationError(int codigo, @NonNull CharSequence texto) {
                    pidiendo = false;
                    alTerminar.con(false);
                }
                // `onAuthenticationFailed` es un intento fallido, no el final: el diálogo sigue abierto.
            });
        BiometricPrompt.PromptInfo info = new BiometricPrompt.PromptInfo.Builder()
            .setTitle(motivo)
            .setAllowedAuthenticators(AUTENTICADORES)
            .build();
        try {
            prompt.authenticate(info);
        } catch (Exception e) {
            pidiendo = false;
            alTerminar.con(false);
        }
    }

    /** Deja la app abierta: sin cubierta y sin nada pendiente. */
    private void soltar() {
        bloqueada = false;
        pedirAlVolver = false;
        salioEn = 0;
        quitarCubierta();
    }

    private void taparYPedir() {
        mostrarCubierta();
        if (pidiendo) return;
        pedirAlVolver = false;
        if (botonReintentar != null) botonReintentar.setVisibility(View.GONE);
        pedir("Desbloquear la app", ok -> {
            if (ok) soltar();
            else mostrarBotonReintentar();
        });
    }

    // ─── Pantalla de bloqueo ──────────────────────────────────────────────

    private void mostrarCubierta() {
        if (cubierta != null && cubierta.getParent() != null) {
            cubierta.bringToFront();
            return;
        }
        // Sin padre: un `setContentView` posterior (apertura en frío) la quitó. Se rehace.
        cubierta = null;
        botonReintentar = null;
        AppCompatActivity actividad = getActivity();
        ViewGroup raiz = actividad.findViewById(android.R.id.content);
        if (raiz == null) return;
        boolean oscuro = (actividad.getResources().getConfiguration().uiMode
            & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;

        FrameLayout c = new FrameLayout(actividad);
        c.setBackgroundColor(oscuro ? Color.BLACK : Color.WHITE);
        // Se queda con los toques: nada de lo de abajo se puede tocar.
        c.setClickable(true);
        c.setFocusable(true);

        LinearLayout columna = new LinearLayout(actividad);
        columna.setOrientation(LinearLayout.VERTICAL);
        columna.setGravity(Gravity.CENTER_HORIZONTAL);

        float dp = actividad.getResources().getDisplayMetrics().density;
        ImageView icono = new ImageView(actividad);
        icono.setImageResource(android.R.drawable.ic_lock_lock);
        icono.setImageTintList(ColorStateList.valueOf(Color.GRAY));
        columna.addView(icono, new LinearLayout.LayoutParams((int) (40 * dp), (int) (40 * dp)));

        Button boton = new Button(actividad);
        boton.setText("Desbloquear");
        boton.setAllCaps(false);
        boton.setVisibility(View.GONE);
        boton.setOnClickListener(v -> taparYPedir());
        LinearLayout.LayoutParams lpBoton = new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lpBoton.topMargin = (int) (32 * dp);
        columna.addView(boton, lpBoton);

        c.addView(columna, new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER));
        raiz.addView(c, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        cubierta = c;
        botonReintentar = boton;
    }

    private void quitarCubierta() {
        if (cubierta == null) return;
        ViewGroup padre = (ViewGroup) cubierta.getParent();
        if (padre != null) padre.removeView(cubierta);
        cubierta = null;
        botonReintentar = null;
    }

    /** Si cancela el desbloqueo, la pantalla sigue tapada y con un botón para reintentar. */
    private void mostrarBotonReintentar() {
        if (botonReintentar != null) botonReintentar.setVisibility(View.VISIBLE);
    }
}
