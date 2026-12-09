package app.tentare;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;

/**
 * Enseña el aviso «tu clase empieza en 15 minutos» cuando salta su alarma
 * (`AvisosLocalesPlugin`). Tocarlo abre la app.
 */
public class AvisoClaseReceiver extends BroadcastReceiver {

    static final String EXTRA_ID = "id";
    static final String EXTRA_TITULO = "titulo";
    static final String EXTRA_CUERPO = "cuerpo";
    static final String CANAL = "clases";

    static void crearCanal(Context ctx) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationChannel canal = new NotificationChannel(CANAL, "Tus clases", NotificationManager.IMPORTANCE_HIGH);
        canal.setDescription("Aviso 15 minutos antes de tu clase");
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        if (nm != null) nm.createNotificationChannel(canal);
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        String id = intent.getStringExtra(EXTRA_ID);
        String titulo = intent.getStringExtra(EXTRA_TITULO);
        if (id == null || titulo == null) return;
        NotificationManagerCompat nm = NotificationManagerCompat.from(ctx);
        if (!nm.areNotificationsEnabled()) return;
        crearCanal(ctx);
        Intent abrir = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
        PendingIntent alTocar = abrir == null ? null : PendingIntent.getActivity(ctx, id.hashCode(), abrir,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, CANAL)
            .setSmallIcon(R.drawable.ic_stat_centra)
            .setColor(ContextCompat.getColor(ctx, R.color.ic_launcher_background_acento))
            .setContentTitle(titulo)
            .setContentText(intent.getStringExtra(EXTRA_CUERPO))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setAutoCancel(true);
        if (alTocar != null) b.setContentIntent(alTocar);
        try {
            nm.notify(id.hashCode(), b.build());
        } catch (SecurityException sinPermiso) {
            // Le quitaron el permiso de avisos después de programarlo: no hay nada que enseñar.
        }
    }
}
