package app.tentare;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * Android borra todas las alarmas al reiniciar el celular y al actualizar la
 * app. Sin esto, los avisos «tu clase empieza en 15 minutos» no sonaban hasta
 * que la alumna volvía a abrir la app. Vuelve a programar los que había
 * (AvisosLocalesPlugin los guarda al programarlos).
 */
public class ReprogramarAvisosReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context ctx, Intent intent) {
        String accion = intent == null ? null : intent.getAction();
        if (!Intent.ACTION_BOOT_COMPLETED.equals(accion) && !Intent.ACTION_MY_PACKAGE_REPLACED.equals(accion)) return;
        AvisosLocalesPlugin.reprogramarGuardados(ctx);
    }
}
